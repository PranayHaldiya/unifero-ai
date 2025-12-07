"use client";

import { Response } from "@/components/ai-elements/response";
import {
  Tool,
  ToolHeader,
  ToolContent,
  // ToolInput,
  // ToolOutput,
} from "@/components/ai-elements/tool";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToolUIPart } from "ai";
import { Search, Calendar } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export type WebSearchToolInput = {
  query: string;
};

export type WebSearchSource = {
  title: string;
  url: string;
  text: string;
  image?: string;
  // Enhanced Firecrawl fields
  publishedDate?: string;
  images?: string[];
};

export type WebSearchResult = {
  sources: WebSearchSource[];
};

export type WebSearchToolOutput = {
  results: WebSearchResult[];
};

export type WebSearchToolUIPart = ToolUIPart<{
  webSearchTool: {
    input: WebSearchToolInput;
    output: WebSearchToolOutput;
  };
}>;

export const WebSearchUIRenderer = ({
  part,
}: {
  part: WebSearchToolUIPart;
}) => {
  // Helper to format published date
  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return null;
    }
  };

  return (
    <Tool className="w-full" defaultOpen={true}>
      <ToolHeader
        icon={<Search className="h-4 w-4 text-muted-foreground" />}
        title="Web Search"
        type={part.type}
        state={part.state}
      />
      <ToolContent className="py-2 w-full">
        {/* <ToolInput input={part.input} /> */}
        {/* <ToolOutput
          output={part.output}
          errorText={part.errorText || undefined}
        /> */}
        {part.errorText && (
          <p className="text-sm text-destructive">{part.errorText}</p>
        )}

        <div className="flex flex-col w-full gap-2">
          {/* Show skeleton loaders when searching (before results are available) */}
          {part.state !== "output-available" && !part.errorText && (
            <>
              {[1, 2, 3].map((i) => (
                <Card
                  key={`skeleton-${i}`}
                  className="p-3 flex flex-row items-start gap-3 bg-transparent"
                >
                  <Skeleton className="h-18 w-18 flex-shrink-0 rounded-sm" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-5/6" />
                  </div>
                </Card>
              ))}
            </>
          )}

          {/* Show actual results when available */}
          {part?.output?.results &&
            part.output.results.length > 0 &&
            part.output.results[0].sources?.map((source: WebSearchSource, sIndex: number) => {
              const formattedDate = formatDate(source.publishedDate);

              return (
                <Card
                  key={`source-${sIndex}`}
                  className="p-3 flex flex-col rounded-md gap-2 bg-transparent"
                >
                    <div className="flex flex-row items-start gap-3">
                      <Avatar className="h-18 w-18 flex-shrink-0 rounded-none">
                        <AvatarImage
                          src={source.image}
                          alt={source.title}
                          className="rounded-sm object-cover"
                        />
                        <AvatarFallback className="rounded-sm">
                          {source.title.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link href={source.url} className="flex-1">
                            <CardTitle className="text-sm hover:underline">
                              {source.title}
                            </CardTitle>
                          </Link>
                          {formattedDate && (
                            <Badge
                              variant="secondary"
                              className="text-xs flex items-center gap-1 flex-shrink-0"
                            >
                              <Calendar className="h-3 w-3" />
                              {formattedDate}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1">
                          <Response
                            components={{
                              h1: (props) => <h1 className="text-sm font-semibold m-0" {...props} />,
                              h2: (props) => <h2 className="text-sm font-semibold m-0" {...props} />,
                              h3: (props) => <h3 className="text-sm font-medium m-0" {...props} />,
                              p: (props) => <span className="text-sm text-muted-foreground block" {...props} />,
                              a: (props) => <a className="text-sm text-primary hover:underline" {...props} />,
                              ul: (props) => <ul className="text-sm list-disc pl-4 m-0" {...props} />,
                              ol: (props) => <ol className="text-sm list-decimal pl-4 m-0" {...props} />,
                              li: (props) => <li className="text-sm text-muted-foreground" {...props} />,
                              code: (props) => <code className="text-xs bg-muted px-1 py-0.5 rounded" {...props} />,
                            }}
                          >
                            {source.text}
                          </Response>
                        </div>
                      </div>
                    </div>
                    {/* Display additional images if available from Firecrawl */}
                    {source.images && source.images.length > 0 && (
                      <div className="flex gap-2 mt-2 overflow-x-auto">
                        {source.images.slice(0, 3).map((img, idx) => (
                          <Image
                            key={idx}
                            src={img}
                            alt={`${source.title} image ${idx + 1}`}
                            width={80}
                            height={80}
                            className="h-20 w-auto rounded object-cover"
                          />
                        ))}
                      </div>
                  )}
                </Card>
              );
            })}
        </div>
      </ToolContent>
    </Tool>
  );
};
