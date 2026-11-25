/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The owner's server-side session id, or null for visitors. */
    owner: string | null;
  }
}
