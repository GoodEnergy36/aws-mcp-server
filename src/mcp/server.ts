import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";
import { pathToFileURL } from "url";

export const server = new Server({
    name: "my-mcp-server",
    version: "1.0.0"
  }, {
    capabilities: {
      resources: {},
      tools: {},
    }
});

// --- Configure your log file path here (filesystem path) ---
const RESOURCE_PATH = path.resolve(
  os.homedir(),
  "Desktop/code/mcp-server/logs.txt"
);

// Derive a proper file:// URL for the MCP resource URI
const RESOURCE_URL = pathToFileURL(RESOURCE_PATH);
const RESOURCE_URI = RESOURCE_URL.href;

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: RESOURCE_URI,
        name: "Application Logs",
        mimeType: "text/plain"
      }
    ]
  };
});

// Read resource contents
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  if (uri !== RESOURCE_URI) {
    throw new Error("Resource not found");
  }

  const logContents = await readLogFile();
  return {
    contents: [
      {
        uri,
        mimeType: "text/plain",
        text: logContents
      }
    ]
  };
});

async function readLogFile(): Promise<string> {
  try {
    const data = await fs.readFile(RESOURCE_PATH, "utf8");
    return data;
  } catch (error: any) {
    if (error?.code === "ENOENT") {
      // If the file doesn’t exist yet, create it empty
      await fs.mkdir(path.dirname(RESOURCE_PATH), { recursive: true });
      await fs.writeFile(RESOURCE_PATH, "", "utf8");
      return "";
    }
    console.error("Error reading log file:", error);
    return "Error reading log file: " + (error instanceof Error ? error.message : String(error));
  }
}
