/** Quem está olhando. As funções de sessão chegam na Task 4. */
export type Viewer = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "member";
};
