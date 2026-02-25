# mcp-airtable

List, query, create, update, and search records across Airtable bases and tables.

## Tools

| Tool | Description |
|------|-------------|
| `list_bases` | List accessible Airtable bases. |
| `list_records` | List records from a table. |
| `get_record` | Get a single record. |
| `create_records` | Create records in a table. |
| `update_record` | Update a record. |
| `search_records` | Search records using filterByFormula. |

## Configuration

| Variable | Required | Description |
|----------|----------|-------------|
| `AIRTABLE_PAT` | Yes | Airtable personal access token |

## Installation

```bash
git clone https://github.com/PetrefiedThunder/mcp-airtable.git
cd mcp-airtable
npm install
npm run build
```

## Usage with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "airtable": {
      "command": "node",
      "args": ["/path/to/mcp-airtable/dist/index.js"],
      "env": {
        "AIRTABLE_PAT": "your-airtable-pat"
      }
    }
  }
}
```

## Usage with npx

```bash
npx mcp-airtable
```

## License

MIT
