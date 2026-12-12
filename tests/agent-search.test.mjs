import assert from "node:assert/strict";
import { test } from "node:test";
import { searchDocuments } from "../src/utils/agentSearch.ts";

const documents = [
  {
    title: "Building tools",
    metadata: "Post",
    tags: ["frontend"],
    description: "Introducing Rspack",
  },
  {
    title: "Bundlers",
    metadata: "Meetup · Alicante",
    tags: ["rspack"],
    description: "Frontend tools",
  },
  {
    title: "Rspack plugins",
    metadata: "Project",
    tags: ["rspack-plugin"],
    description: "Build tools",
  },
];

test("search ranks titles before tags and descriptions across collections", () => {
  assert.deepEqual(searchDocuments(documents, " RSPACK "), [
    documents[2],
    documents[1],
    documents[0],
  ]);
  assert.deepEqual(searchDocuments(documents, "alicante Rspack"), [
    documents[1],
  ]);
  assert.deepEqual(searchDocuments(documents, "rspack missing"), []);
});

test("hashtags match whole tags, not partial tags or titles", () => {
  assert.deepEqual(searchDocuments(documents, "#Rspack"), [documents[1]]);
  assert.deepEqual(searchDocuments(documents, "#"), []);
});
