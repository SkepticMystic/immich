import { Writable } from 'node:stream';
import { SyncItem } from 'src/dtos/sync.dto.js';
import { SyncEntityType } from 'src/enum.js';
import type { SyncAck } from 'src/types.js';
import { ClientDisconnectedError, waitForDrain } from 'src/utils/response.js';

type Impossible<K extends keyof any> = {
  [P in K]: never;
};

type Exact<T, U extends T = T> = U & Impossible<Exclude<keyof U, keyof T>>;

export const fromAck = (ack: string): SyncAck => {
  const [type, updateId, extraId] = ack.split('|', 3);
  return { type: type as SyncEntityType, updateId, extraId };
};

export const toAck = ({ type, updateId, extraId }: SyncAck) =>
  [type, updateId, extraId].filter((v) => v !== undefined).join('|');

export const mapJsonLine = (object: unknown) => JSON.stringify(object) + '\n';

export type SerializeOptions<T extends keyof SyncItem, D extends SyncItem[T]> = {
  type: T;
  data: Exact<SyncItem[T], D>;
  ids: [string] | [string, string];
  ackType?: SyncEntityType;
};

export const serialize = <T extends keyof SyncItem, D extends SyncItem[T]>({
  type,
  data,
  ids,
  ackType = type,
}: SerializeOptions<T, D>) =>
  mapJsonLine({ type, data, ack: toAck({ type: ackType, updateId: ids[0], extraId: ids[1] }) });

export class SyncWriter {
  private pending = '';

  constructor(private stream: Writable) {}

  async write<T extends keyof SyncItem, D extends SyncItem[T]>(item: SerializeOptions<T, D>) {
    if (this.stream.destroyed || this.stream.writableEnded) {
      throw new ClientDisconnectedError();
    }

    this.pending += serialize(item);
    if (this.pending.length >= this.stream.writableHighWaterMark) {
      await this.flush();
    }
  }

  async end() {
    await this.flush();
    this.stream.end();
  }

  async flush() {
    if (this.pending === '') {
      return;
    }

    if (this.stream.destroyed || this.stream.writableEnded) {
      throw new ClientDisconnectedError();
    }

    const lines = this.pending;
    this.pending = '';

    // indicates back pressure, so we wait for 'drain' event
    if (!this.stream.write(lines)) {
      await waitForDrain(this.stream);
    }
  }
}
