import { webSearchTool } from "./search";
import { firecrawlSearchTool } from "./firecrawl";

// Conditional tool selection based on user preference
export const getSearchTools = (useFirecrawl: boolean = false) => ({
  webSearchTool: useFirecrawl ? firecrawlSearchTool : webSearchTool,
});

// Default export for backwards compatibility
export const tools = {
  webSearchTool,
};
