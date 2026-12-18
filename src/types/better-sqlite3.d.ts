declare module "better-sqlite3" {
  interface BetterSqlite3Options {
    readonly?: boolean;
    timeout?: number;
  }
  interface BetterSqlite3Database {
    pragma(source: string): unknown;
    close(): void;
  }
  export default class Database implements BetterSqlite3Database {
    constructor(filename: string, options?: BetterSqlite3Options);
    pragma(source: string): unknown;
    close(): void;
  }
}
