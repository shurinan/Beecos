import { describe, expect, it } from "vitest";
import { pickOpenJobs } from "./HomeJobs";
import type { PostWithAuthor } from "./PostCard";

const post = (id: string) => ({ id }) as PostWithAuthor;

describe("pickOpenJobs", () => {
  it("tira as vagas já preenchidas e mantém a ordem (mais nova primeiro)", () => {
    const posts = [post("a"), post("b"), post("c")];
    const slots = { b: { vacancies: 1, taken: 1 } };
    expect(pickOpenJobs(posts, slots).map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("fica só com as vagas da home", () => {
    const posts = Array.from({ length: 10 }, (_, i) => post(String(i)));
    expect(pickOpenJobs(posts, {})).toHaveLength(6);
  });

  it("vaga com lugar sobrando continua", () => {
    const posts = [post("a")];
    const slots = { a: { vacancies: 3, taken: 2 } };
    expect(pickOpenJobs(posts, slots).map((p) => p.id)).toEqual(["a"]);
  });
});
