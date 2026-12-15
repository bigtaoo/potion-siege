// The public half of the owner's remote config key (scripts/remoteConfig.mjs keygen prints it;
// server/README.md has the steps). The game takes only tables this key's private half signed;
// while it is null the game never asks for a table and runs on its built-in numbers.
// A public key is no secret: it only checks signatures. The private key never enters the repo.

export const REMOTE_PUBLIC_KEY: JsonWebKey | null = {
  kty: 'EC',
  crv: 'P-256',
  x: 'WurQCsMBSmTX_efCGszZZbS8j190dDGem6hcxg3VO9Y',
  y: 'Cyqb6VcppoVjGIajrEmX28eAgCVvIJEgPUzR4mUYDZc',
};
