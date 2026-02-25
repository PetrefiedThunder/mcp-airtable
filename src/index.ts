#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE = "https://api.airtable.com/v0";
const RATE_LIMIT_MS = 200; // 5 req/sec
let last = 0;

function getToken(): string {
  const t = process.env.AIRTABLE_PAT;
  if (!t) throw new Error("AIRTABLE_PAT required (personal access token)");
  return t;
}

async function atFetch(path: string, method = "GET", body?: any): Promise<any> {
  const now = Date.now(); if (now - last < RATE_LIMIT_MS) await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - (now - last)));
  last = Date.now();
  const opts: RequestInit = { method, headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${(await res.text()).slice(0, 500)}`);
  return res.json();
}

const server = new McpServer({ name: "mcp-airtable", version: "1.0.0" });

server.tool("list_bases", "List accessible Airtable bases.", {}, async () => {
  const d = await fetch("https://api.airtable.com/v0/meta/bases", {
    headers: { Authorization: `Bearer ${getToken()}` },
  }).then((r) => r.json());
  return { content: [{ type: "text" as const, text: JSON.stringify(d.bases?.map((b: any) => ({ id: b.id, name: b.name })), null, 2) }] };
});

server.tool("list_records", "List records from a table.", {
  baseId: z.string(), tableIdOrName: z.string(),
  maxRecords: z.number().min(1).max(100).default(20),
  filterFormula: z.string().optional().describe("Airtable formula filter"),
  sort: z.string().optional().describe("Field name to sort by"),
}, async ({ baseId, tableIdOrName, maxRecords, filterFormula, sort }) => {
  const p = new URLSearchParams({ maxRecords: String(maxRecords) });
  if (filterFormula) p.set("filterByFormula", filterFormula);
  if (sort) p.set("sort[0][field]", sort);
  const d = await atFetch(`/${baseId}/${encodeURIComponent(tableIdOrName)}?${p}`);
  return { content: [{ type: "text" as const, text: JSON.stringify(d.records?.map((r: any) => ({ id: r.id, fields: r.fields })), null, 2) }] };
});

server.tool("get_record", "Get a single record.", {
  baseId: z.string(), tableIdOrName: z.string(), recordId: z.string(),
}, async ({ baseId, tableIdOrName, recordId }) => {
  const d = await atFetch(`/${baseId}/${encodeURIComponent(tableIdOrName)}/${recordId}`);
  return { content: [{ type: "text" as const, text: JSON.stringify({ id: d.id, fields: d.fields }, null, 2) }] };
});

server.tool("create_records", "Create records in a table.", {
  baseId: z.string(), tableIdOrName: z.string(),
  records: z.array(z.record(z.string(), z.any())).describe("Array of field objects"),
}, async ({ baseId, tableIdOrName, records }) => {
  const d = await atFetch(`/${baseId}/${encodeURIComponent(tableIdOrName)}`, "POST", {
    records: records.map((fields) => ({ fields })),
  });
  return { content: [{ type: "text" as const, text: JSON.stringify(d.records?.map((r: any) => ({ id: r.id })), null, 2) }] };
});

server.tool("update_record", "Update a record.", {
  baseId: z.string(), tableIdOrName: z.string(), recordId: z.string(),
  fields: z.record(z.string(), z.any()),
}, async ({ baseId, tableIdOrName, recordId, fields }) => {
  const d = await atFetch(`/${baseId}/${encodeURIComponent(tableIdOrName)}/${recordId}`, "PATCH", { fields });
  return { content: [{ type: "text" as const, text: JSON.stringify({ id: d.id, fields: d.fields }, null, 2) }] };
});

server.tool("search_records", "Search records using filterByFormula.", {
  baseId: z.string(), tableIdOrName: z.string(),
  formula: z.string().describe("Airtable formula (e.g. \"FIND('test', {Name})\")"),
  maxRecords: z.number().min(1).max(100).default(20),
}, async ({ baseId, tableIdOrName, formula, maxRecords }) => {
  const p = new URLSearchParams({ filterByFormula: formula, maxRecords: String(maxRecords) });
  const d = await atFetch(`/${baseId}/${encodeURIComponent(tableIdOrName)}?${p}`);
  return { content: [{ type: "text" as const, text: JSON.stringify(d.records?.map((r: any) => ({ id: r.id, fields: r.fields })), null, 2) }] };
});

async function main() { const t = new StdioServerTransport(); await server.connect(t); }
main().catch((e) => { console.error("Fatal:", e); process.exit(1); });
