export function getIdentity(request: unknown): Promise<{
  verified: boolean;
  reason?: string;
  kind?: string;
  sub?: string;
  email?: string;
  name?: string;
}>;

export function requireIdentity(request: Request): Promise<
  | {
      verified: true;
      kind: string;
      sub: string;
      email: string;
      name: string;
    }
  | Response
>;
