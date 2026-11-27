/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** True when the request carries a valid admin session. */
    isAdmin: boolean;
  }
}

/** Cloudflare Workers global: a pass-through stream with a known length (used to stream videos to GitHub). */
declare class FixedLengthStream extends TransformStream<Uint8Array, Uint8Array> {
  constructor(length: number | bigint);
}
