import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fromName, listPublished, publish, readPublished, SERVER } from "../site/server.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

/** Answers every call with this, and keeps what was asked. */
function answer(status, body) {
  const calls = [];
  globalThis.fetch = async (address, options) => {
    calls.push({ address, ...options });
    return new Response(body, { status });
  };
  return calls;
}

test("the name gives back the study and the number", () => {
  assert.deepEqual(fromName("configuracao-adriana-piloto-2"),
    { name: "configuracao-adriana-piloto-2", studyCode: "adriana-piloto", configVersion: 2 });
  assert.equal(fromName("configuracao-estudo-3-12").studyCode, "estudo-3");
});

test("the list and one configuration are read without a password", async () => {
  answer(200, '{"configs":[{"name":"configuracao-adriana-1","publishedAt":"2027-01-01T00:00:00Z"}]}');
  assert.deepEqual(await listPublished(), [fromName("configuracao-adriana-1")]);
  const calls = answer(200, "{ 1.0 }");
  assert.equal(await readPublished("configuracao-adriana-1"), "{ 1.0 }");
  assert.equal(calls[0].address, SERVER + "/api/configuracoes/configuracao-adriana-1");
  assert.equal(calls[0].headers, undefined);
});

test("publishing sends the text as it is, and the password in the header", async () => {
  const calls = answer(201, '{"name":"configuracao-adriana-1"}');
  assert.equal(await publish("{\n}\n", " ção 1 "), "configuracao-adriana-1");
  assert.equal(calls[0].body, "{\n}\n");
  assert.equal(calls[0].headers.Authorization, "Bearer " + encodeURIComponent("ção 1"));
  assert.ok(!calls[0].address.includes("?"));
});

test("a refusal explains itself, whatever the answer is", async () => {
  answer(409, '{"erro":"Já existe outra."}');
  await assert.rejects(publish("{}", "a"), { message: "Já existe outra." });
  answer(429, "error code: 1027");
  await assert.rejects(publish("{}", "a"), /Tente de novo mais tarde/);
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  await assert.rejects(listPublished(), /Verifique a internet/);
});
