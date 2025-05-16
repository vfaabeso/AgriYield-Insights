
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { summarizeYieldTable } from '@/ai/flows/summarize-yield-data-flow';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bot, Send, Loader2, AlertCircle } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

interface AIInsightsBoxProps {
  processedTableData: ProvinceYieldAnalysis[];
}

export function AIInsightsBox({ processedTableData }: AIInsightsBoxProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Placeholder states for chat functionality
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [currentUserInput, setCurrentUserInput] = useState<string>('');
  const [isLoadingChatResponse, setIsLoadingChatResponse] = useState<boolean>(false);

  useEffect(() => {
    if (processedTableData && processedTableData.length > 0) {
      const fetchSummary = async () => {
        setIsLoadingSummary(true);
        setSummaryError(null);
        try {
          // Map to ensure yield2022 is number or null, not undefined for AI
          const tableDataForAI = processedTableData.map(item => ({
            ...item,
            yield2022: item.yield2022 === undefined ? null : item.yield2022,
          }));

          const result = await summarizeYieldTable({ tableData: tableDataForAI });
          setSummary(result.summary);
        } catch (error) {
          console.error("Error fetching AI summary:", error);
          setSummaryError("Failed to load AI summary. Please try again later.");
          setSummary(null);
        } finally {
          setIsLoadingSummary(false);
        }
      };
      fetchSummary();
    } else {
      setSummary("No data currently displayed in the table to summarize. Adjust filters or wait for data to load.");
      setIsLoadingSummary(false);
      setSummaryError(null);
    }
  }, [processedTableData]);

  const handleSendMessage = async () => {
    if (!currentUserInput.trim()) return;
    // Basic chat placeholder logic
    const newUserMessage = { role: 'user' as const, content: currentUserInput };
    setChatMessages(prev => [...prev, newUserMessage]);
    setCurrentUserInput('');
    setIsLoadingChatResponse(true);
    // Simulate AI response for now
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: 'assistant' as const, content: "Chat functionality is under development. I received: " + newUserMessage.content }]);
      setIsLoadingChatResponse(false);
    }, 1000);
  };


  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Bot className="mr-2 h-6 w-6 text-primary" />
          AI-Powered Insights & Chat
        </CardTitle>
        <CardDescription>
          Get quick summaries and ask questions about the displayed yield data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2 text-foreground/90">Data Summary</h3>
          {isLoadingSummary && (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Generating summary...</span>
            </div>
          )}
          {summaryError && (
            <div className="flex items-center space-x-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>{summaryError}</span>
            </div>
          )}
          {summary && !isLoadingSummary && !summaryError && (
            <div className="p-3 bg-muted/50 rounded-md text-sm whitespace-pre-line">
              {summary}
            </div>
          )}
        </div>

        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold mb-2 text-foreground/90">Chat with Data AI</h3>
           <ScrollArea className="h-[200px] w-full rounded-md border p-2 mb-2 bg-muted/20">
            {chatMessages.map((msg, index) => (
              <div key={index} className={`mb-2 p-2 rounded-md text-sm ${msg.role === 'user' ? 'bg-primary/10 text-primary-foreground ml-auto' : 'bg-secondary text-secondary-foreground'}`}>
                <span className="font-semibold capitalize">{msg.role === 'user' ? 'You' : 'AI'}: </span>
                {msg.content}
              </div>
            ))}
            {isLoadingChatResponse && (
                 <div className="flex items-center space-x-2 text-muted-foreground p-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI is thinking...</span>
                </div>
            )}
            {chatMessages.length === 0 && !isLoadingChatResponse && (
                <p className="text-muted-foreground text-center py-8">Ask a question about the table data.</p>
            )}
          </ScrollArea>
          <div className="flex items-center gap-2">
            <Textarea
              placeholder="Ask about trends, alerts, or specific provinces... (Chat feature in development)"
              value={currentUserInput}
              onChange={(e) => setCurrentUserInput(e.target.value)}
              className="flex-1 text-sm"
              rows={2}
              disabled // Enable when chat flow is ready
            />
            <Button onClick={handleSendMessage} disabled> {/* Enable when chat flow is ready */}
              <Send className="h-4 w-4 mr-2" /> Send
            </Button>
          </div>
           <p className="text-xs text-muted-foreground mt-1">Note: Chat functionality is currently a placeholder.</p>
        </div>
      </CardContent>
    </Card>
  );
}
