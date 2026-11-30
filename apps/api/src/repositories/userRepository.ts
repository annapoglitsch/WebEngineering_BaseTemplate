export interface UserRepository {
  create(email: string, passwordHash: string): Promise<{ id: string } | null>;
}
