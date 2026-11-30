export interface UserRepository {
  create(email: string, passwordHash: string): Promise<{ id: string } | null>;
  findByEmail(email: string): Promise<{
    id: string;
    passwordHash: string;
  } | null>;

  findById(id: string): Promise<{
    id: string;
    email: string;
    role: string;
  } | null>;
}
