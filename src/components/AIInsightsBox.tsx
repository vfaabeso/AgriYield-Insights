
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import type { RiceYield } from '@/services/philippines-statistics-authority';
import type { RegionConsumptionAnalysis } from '@/types/consumption'; // Import consumption type
import { summarizeYieldTable } from '@/ai/flows/summarize-yield-data-flow';
import { chatWithAgriData, type ChatMessage, ChatWithAgriDataInputSchema } from '@/ai/flows/chat-with-agri-data-flow'; // Updated import
import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bot, Send, Loader2, AlertCircle, User } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

interface AIInsightsBoxProps {
  analyzedYieldData: ProvinceYieldAnalysis[]; // For summary and latest yield context
  allHistoricalYieldData: RiceYield[]; // For full historical yield context
  consumptionData: RegionConsumptionAnalysis[]; // For consumption context
}

export function AIInsightsBox({ analyzedYieldData, allHistoricalYieldData, consumptionData }: AIInsightsBoxProps) {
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
    if (analyzedYieldData && analyzedYieldData.length > 0) {
      const fetchSummary = async () => {
        setIsLoadingSummary(true);
        setSummaryError(null);
        try {
          const yieldDataForAISummary = analyzedYieldData.map(item => ({
            ...item,
            yield2022: item.yield2022 === undefined ? null : item.yield2022,
          }));

          const result = await summarizeYieldTable({ tableData: yieldDataForAISummary });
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
      setSummary("No yield data currently available to summarize.");
      // Don't clear chat if other data sources are present
      setIsLoadingSummary(false);
      setSummaryError(null);
    }
  }, [analyzedYieldData]);

  const handleSendMessage = async () => {
    if (!currentUserInput.trim()) return;
    const newUserMessage: ChatMessage = { role: 'user', content: currentUserInput.trim() };
    setChatMessages(prev => [...prev, newUserMessage]);
    const currentQuery = currentUserInput.trim();
    setCurrentUserInput('');
    setIsLoadingChatResponse(true);
    setChatError(null);

    try {
      const yieldAnalysisForAI = analyzedYieldData.map(item => ({
        ...item,
        yield2022: item.yield2022 === undefined ? null : item.yield2022,
      }));
      
      const historicalYieldForAI = allHistoricalYieldData || [];
      const consumptionForAI = consumptionData || [];

      // Validate input against Zod schema before sending (optional but good practice)
      const inputForFlow = {
        currentUserQuery: currentQuery,
        chatHistory: chatMessages,
        latestYieldAnalysis: yieldAnalysisForAI,
        allHistoricalYieldData: historicalYieldForAI,
        regionConsumptionData: consumptionForAI,
      };
       // const validatedInput = ChatWithAgriDataInputSchema.parse(inputForFlow); // Uncomment for strict validation

      const result = await chatWithAgriData(inputForFlow); // Use inputForFlow or validatedInput
      setChatMessages(prev => [...prev, { role: 'assistant', content: result.aiResponse }]);
    } catch (error: any) {
      console.error("Error fetching AI chat response:", error);
      if (error.issues) { // Zod validation error
        setChatError("Data format error. Please try again.");
        console.error("Zod validation issues:", error.issues);
      } else {
        setChatError("AI failed to respond. Please try again.");
      }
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
  
  const noDataToChat = (
    (!analyzedYieldData || analyzedYieldData.length === 0) &&
    (!allHistoricalYieldData || allHistoricalYieldData.length === 0) &&
    (!consumptionData || consumptionData.length === 0)
  );
  const summaryPromptText = "Get quick summaries of provincial rice yield and ask questions about yield and regional consumption data."


  return (
    <Card className="mt-0"> {/* Removed mt-6 to allow page.tsx to control spacing */}
      <CardHeader>
        <CardTitle className="flex items-center">
          <Bot className="mr-2 h-6 w-6 text-primary" />
          AI-Powered Insights & Chat
        </CardTitle>
        <CardDescription>
          {summaryPromptText}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2 text-foreground/90">Data Summary (Yield Table View)</h3>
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
           {(!summary && !isLoadingSummary && !summaryError && (!analyzedYieldData || analyzedYieldData.length === 0)) && (
             <p className="text-muted-foreground text-sm">No yield data available to summarize.</p>
           )}
        </div>

        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold mb-2 text-foreground/90">Chat with AgriData AI</h3>
           <ScrollArea className="h-[250px] w-full rounded-md border p-3 mb-3 bg-muted/20" ref={scrollAreaRef}>
            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={cn(
                  "mb-3 p-3 rounded-lg text-sm flex gap-x-2 items-start",
                  msg.role === 'user' ? 'bg-primary/10 text-primary justify-end' : 'bg-secondary text-secondary-foreground'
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
                 noDataToChat ?
                 <p className="text-muted-foreground text-center py-16">No data available to chat about.</p> :
                 <p className="text-muted-foreground text-center py-16">Ask about yield or consumption data to start the chat.</p>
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
              placeholder={noDataToChat ? "No data available to chat about." : "Ask about yield trends, alerts, consumption, or historical data..."}
              value={currentUserInput}
              onChange={(e) => setCurrentUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 text-sm min-h-[40px]"
              rows={1}
              disabled={isLoadingChatResponse || noDataToChat}
            />
            <Button
              onClick={handleSendMessage}
              disabled={isLoadingChatResponse || !currentUserInput.trim() || noDataToChat}
              className="h-auto py-2.5"
            >
              <Send className="h-4 w-4 mr-0 sm:mr-2" /> <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
