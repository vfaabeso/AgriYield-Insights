
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { summarizeYieldTable } from '@/ai/flows/summarize-yield-data-flow';
import { chatWithYieldData, type ChatMessage } from '@/ai/flows/chat-with-yield-data-flow';
import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bot, Send, Loader2, AlertCircle, User } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

interface AIInsightsBoxProps {
  processedTableData: ProvinceYieldAnalysis[];
}

export function AIInsightsBox({ processedTableData }: AIInsightsBoxProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentUserInput, setCurrentUserInput] = useState<string>('');
  const [isLoadingChatResponse, setIsLoadingChatResponse] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);


  // Scroll to bottom of chat messages
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('div'); // Target the viewport div
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [chatMessages]);


  useEffect(() => {
    if (processedTableData && processedTableData.length > 0) {
      const fetchSummary = async () => {
        setIsLoadingSummary(true);
        setSummaryError(null);
        try {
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
      setChatMessages([]); // Clear chat if table data is gone
      setIsLoadingSummary(false);
      setSummaryError(null);
    }
  }, [processedTableData]);

  const handleSendMessage = async () => {
    if (!currentUserInput.trim()) return;
    const newUserMessage: ChatMessage = { role: 'user', content: currentUserInput.trim() };
    setChatMessages(prev => [...prev, newUserMessage]);
    const currentQuery = currentUserInput.trim();
    setCurrentUserInput('');
    setIsLoadingChatResponse(true);
    setChatError(null);

    try {
      const tableDataForAI = processedTableData.map(item => ({
        ...item,
        yield2022: item.yield2022 === undefined ? null : item.yield2022,
      }));

      const result = await chatWithYieldData({
        currentUserQuery: currentQuery,
        chatHistory: chatMessages, // Send history *before* adding the new user message for the AI context
        tableData: tableDataForAI,
      });
      setChatMessages(prev => [...prev, { role: 'assistant', content: result.aiResponse }]);
    } catch (error) {
      console.error("Error fetching AI chat response:", error);
      setChatError("AI failed to respond. Please try again.");
      // Optionally add an error message to chat
      // setChatMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error." }]);
    } finally {
      setIsLoadingChatResponse(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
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
           <ScrollArea className="h-[250px] w-full rounded-md border p-3 mb-3 bg-muted/20" ref={scrollAreaRef}>
            {chatMessages.map((msg, index) => (
              <div 
                key={index} 
                className={cn(
                  "mb-3 p-3 rounded-lg text-sm flex gap-x-2 items-start", 
                  msg.role === 'user' ? 'bg-primary/10 text-primary-foreground justify-end' : 'bg-secondary text-secondary-foreground'
                )}
              >
                {msg.role === 'assistant' && <Bot className="h-5 w-5 shrink-0 text-primary" />}
                <p className={cn("max-w-[90%] whitespace-pre-line", msg.role === 'user' ? 'order-1 text-right' : 'order-2 text-left')}>
                    {msg.content}
                </p>
                {msg.role === 'user' && <User className="h-5 w-5 shrink-0 text-primary/80 order-2" />}
              </div>
            ))}
            {isLoadingChatResponse && (
                 <div className="flex items-center space-x-2 text-muted-foreground p-2 justify-start">
                    <Bot className="h-5 w-5 shrink-0 text-primary animate-pulse" />
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI is thinking...</span>
                </div>
            )}
            {chatMessages.length === 0 && !isLoadingChatResponse && (
                <p className="text-muted-foreground text-center py-16">Ask a question about the table data to start the chat.</p>
            )}
          </ScrollArea>
          {chatError && (
            <div className="flex items-center space-x-2 text-destructive mb-2 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{chatError}</span>
            </div>
          )}
          <div className="flex items-start gap-2">
            <Textarea
              ref={textareaRef}
              placeholder={processedTableData.length > 0 ? "Ask about trends, alerts, or specific provinces..." : "No table data to chat about."}
              value={currentUserInput}
              onChange={(e) => setCurrentUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 text-sm min-h-[40px]"
              rows={1}
              disabled={isLoadingChatResponse || processedTableData.length === 0}
            />
            <Button 
              onClick={handleSendMessage} 
              disabled={isLoadingChatResponse || !currentUserInput.trim() || processedTableData.length === 0}
              className="h-auto py-2.5" // Adjust button height to better match textarea
            >
              <Send className="h-4 w-4 mr-0 sm:mr-2" /> <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
