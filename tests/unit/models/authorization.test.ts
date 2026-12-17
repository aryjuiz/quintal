import {
  authoredMomentSql,
  ownMomentSql,
  visibleMomentSql,
} from "models/authorization/moments";
import { visiblePersonSql } from "models/authorization/people";

const squash = (sql: string) => sql.replace(/\s+/g, " ").trim();

describe("visibleMomentSql", () => {
  test("the author, the author's circle and the whole quintal read a live moment", () => {
    expect(squash(visibleMomentSql("x", "$2"))).toBe(
      squash(`(x.deleted_at IS NULL AND (
        x.author_id = $2
        OR (NOT EXISTS (
          SELECT 1 FROM deletion_requests dr0
           WHERE dr0.user_id = x.author_id AND dr0.canceled_at IS NULL)
        AND EXISTS (
          SELECT 1 FROM moment_grants g0
           WHERE g0.moment_id = x.id
             AND (g0.target = 'quintal'
                  OR EXISTS (SELECT 1 FROM circles c0
                               JOIN circle_members cm0 ON cm0.circle_id = c0.id
                              WHERE c0.id = g0.circle_id
                                AND c0.owner_id = x.author_id
                                AND cm0.user_id = $2))))))`),
    );
  });

  test("refuses anything that is not a plain alias or a $n parameter", () => {
    expect(() => visibleMomentSql("m; DROP", "$1")).toThrow(Error);
    expect(() => visibleMomentSql("m", "1")).toThrow(Error);
    expect(() => visibleMomentSql("M", "$1")).toThrow(Error);
    expect(() => visibleMomentSql("m", "$1 OR true")).toThrow(Error);
    // As subconsultas usam aliases com algarismo, que um alias válido não tem.
    expect(() => visibleMomentSql("g0", "$1")).toThrow(Error);
  });
});

describe("ownMomentSql", () => {
  test("only the author's own moments, for pages that are mine", () => {
    expect(ownMomentSql("m", "$1")).toBe("(m.author_id = $1)");
  });

  test("refuses anything that is not a plain alias or a $n parameter", () => {
    expect(() => ownMomentSql("m; DROP", "$1")).toThrow(Error);
    expect(() => ownMomentSql("m", "1")).toThrow(Error);
    expect(() => ownMomentSql("m", "$1 OR true")).toThrow(Error);
  });
});

describe("authoredMomentSql", () => {
  test("only the author may write, deleted or not", () => {
    expect(authoredMomentSql("m", "$2")).toBe("(m.author_id = $2)");
  });

  test("refuses anything that is not a plain alias or a $n parameter", () => {
    expect(() => authoredMomentSql("m; DROP", "$1")).toThrow(Error);
    expect(() => authoredMomentSql("m", "1")).toThrow(Error);
    expect(() => authoredMomentSql("m", "$1 OR true")).toThrow(Error);
  });
});

describe("visiblePersonSql", () => {
  test("the viewer herself, or a live account in her circle or with a moment she reads", () => {
    expect(squash(visiblePersonSql("x", "$2"))).toBe(
      squash(`(x.id = $2
        OR (NOT EXISTS (
          SELECT 1 FROM deletion_requests dr1
           WHERE dr1.user_id = x.id AND dr1.canceled_at IS NULL)
        AND (EXISTS (
          SELECT 1 FROM circles c1
            JOIN circle_members cm1 ON cm1.circle_id = c1.id
           WHERE c1.owner_id = x.id AND cm1.user_id = $2)
        OR EXISTS (
          SELECT 1 FROM moments person_moment
           WHERE person_moment.author_id = x.id
             AND ${visibleMomentSql("person_moment", "$2")}))))`),
    );
  });

  test("refuses anything that is not a plain alias or a $n parameter", () => {
    expect(() => visiblePersonSql("u; DROP", "$1")).toThrow(Error);
    expect(() => visiblePersonSql("U", "$1")).toThrow(Error);
    expect(() => visiblePersonSql("u", "1")).toThrow(Error);
    expect(() => visiblePersonSql("u", "$1 OR true")).toThrow(Error);
    expect(() => visiblePersonSql("c1", "$1")).toThrow(Error);
  });

  test("refuses the alias reserved for its own inner moments", () => {
    expect(() => visiblePersonSql("person_moment", "$1")).toThrow(Error);
  });
});
