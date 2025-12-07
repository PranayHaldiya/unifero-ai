import { tool } from "ai";
import FirecrawlApp from "@mendable/firecrawl-js";
import { z } from "zod";

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY!,
});

export const firecrawlSearchTool = tool({
  name: "webSearchTool",
  description: `ADVANCED SEARCH TOOL: Enhanced web search with deep content extraction using Firecrawl. Provides richer, more comprehensive content than standard search.

🔍 BEST FOR:
• In-depth research requiring full article content
• Complex websites with JavaScript-heavy pages
• Sites requiring better content extraction
• When you need structured, clean markdown content
• Extracting metadata like published dates and images

💡 ADVANTAGES OVER STANDARD SEARCH:
• Full markdown content extraction (not just snippets)
• Better handling of dynamic/JavaScript sites
• Enhanced metadata (published dates, images)
• Cleaner, more structured content
• Higher quality text extraction

Use this when the user enables "Advanced Search" or when deeper content extraction would benefit the response quality.`,
  inputSchema: z.object({
    query: z
      .string()
      .min(1)
      .max(200)
      .describe(
        "Focused search query with specific keywords. Use the same query optimization as standard search."
      ),
  }),
  execute: async ({ query }) => {
    try {
      // Perform search with Firecrawl - includes full content scraping
      const searchResults = await firecrawl.search(query, {
        limit: 5,
        scrapeOptions: {
          formats: ["markdown", "html", "links"],
          onlyMainContent: true,
        },
      });

      // Extract results from the correct structure
      // Firecrawl returns { web: [...] } or { data: [...] } depending on version
      const resultsData = (searchResults.web || (searchResults as { data?: unknown[] }).data || []) as Array<{
        title?: string;
        url: string;
        markdown?: string;
        description?: string;
        metadata?: {
          ogImage?: string;
          favicon?: string;
          publishedTime?: string;
          images?: string[];
        };
        ogImage?: string;
        favicon?: string;
        publishedTime?: string;
        images?: string[];
      }>;
      
      if (!Array.isArray(resultsData) || resultsData.length === 0) {
        console.warn("⚠️ Firecrawl returned no results or unexpected format");
        return {
          results: [
            {
              sources: [
                {
                  title: "No Results",
                  url: "",
                  text: "No results found. Please try a different query.",
                  image: undefined,
                },
              ],
            },
          ],
        };
      }

      // Helper function to clean markdown content
      const cleanMarkdownContent = (markdown: string): string => {
        if (!markdown) return "";
        
        // Remove common navigation/UI elements
        const cleaned = markdown
          // Remove "Skip to content" and similar navigation
          .replace(/skip\s+to\s+(main\s+)?content/gi, "")
          // Remove image alt text patterns like [dark logo], [icon], etc.
          .replace(/\[[\w\s-]*logo[\w\s-]*\]/gi, "")
          .replace(/\[[\w\s-]*icon[\w\s-]*\]/gi, "")
          // Remove standalone image markdown without descriptive text
          .replace(/!\[[\w\s-]*\]\([^\)]+\)/g, "")
          // Remove very long URLs (likely image CDN URLs)
          .replace(/https?:\/\/[^\s]{100,}/g, "")
          // Remove excessive newlines
          .replace(/\n{3,}/g, "\n\n")
          // Remove navigation menu patterns
          .replace(/\n\s*[\[\(][\w\s]+[\]\)]\s*\n/g, "\n")
          // Trim whitespace
          .trim();
        
        return cleaned;
      };

      // Extract meaningful text from markdown or description
      const extractMainContent = (result: { markdown?: string; description?: string }): string => {
        const markdown = result.markdown || "";
        const description = result.description || "";
        
        if (markdown) {
          const cleaned = cleanMarkdownContent(markdown);
          // Take first substantial paragraph (at least 50 chars)
          const paragraphs = cleaned
            .split("\n\n")
            .map(p => p.trim())
            .filter(p => p.length > 50 && !p.startsWith("#"));
          
          if (paragraphs.length > 0) {
            // Combine first 2-3 paragraphs for better context
            return paragraphs.slice(0, 3).join("\n\n");
          }
        }
        
        return description || "No content preview available.";
      };

      // Map Firecrawl results to our standardized format with enhanced data
      const sources = resultsData.map((result) => {
        const mainContent = extractMainContent(result);
        
        return {
          title: result.title || "Untitled",
          url: result.url,
          // Use cleaned main content (limited to 600 chars for preview)
          text: mainContent.slice(0, 600) + (mainContent.length > 600 ? "..." : ""),
          image:
            result.metadata?.ogImage ||
            result.metadata?.favicon ||
            result.ogImage ||
            result.favicon ||
            undefined,
          publishedDate:
            result.metadata?.publishedTime ||
            result.publishedTime ||
            undefined,
          images:
            result.metadata?.images?.slice(0, 3) ||
            result.images?.slice(0, 3) ||
            undefined,
        };
      });

      console.log(`✅ Firecrawl found ${sources.length} enhanced results`);
      return { results: [{ sources }] };
    } catch (err) {
      console.error("❌ Firecrawl Search Error:", err);

      // Return helpful error information
      const errorMessage =
        err instanceof Error ? err.message : "Unknown search error";
      return {
        results: [
          {
            sources: [
              {
                title: "Advanced Search Error",
                url: "",
                text: `Unable to perform advanced search: ${errorMessage}. This may be due to rate limits or API issues. Please try again or use standard search.`,
                image: undefined,
              },
            ],
          },
        ],
      };
    }
  },
});
