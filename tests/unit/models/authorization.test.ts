import {
  authoredMomentSql,
  visibleMomentSql,
} from "models/authorization/moments";

describe("visibleMomentSql", () => {
  test("in M1 only the author sees a moment that is not deleted", () => {
    expect(visibleMomentSql("m", "$1")).toBe(
      "(m.deleted_at IS NULL AND m.author_id = $1)",
    );
  });

  test("refuses anything that is not a plain alias or a $n parameter", () => {
    expect(() => visibleMomentSql("m; DROP", "$1")).toThrow(Error);
    expect(() => visibleMomentSql("m", "1")).toThrow(Error);
    expect(() => visibleMomentSql("M", "$1")).toThrow(Error);
    expect(() => visibleMomentSql("m", "$1 OR true")).toThrow(Error);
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
