
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import type { RiceYield } from '@/services/philippines-statistics-authority';
import type { RegionConsumptionAnalysis } from '@/types/consumption';
import { summarizeAgriData } from '@/ai/flows/summarize-agri-data-flow'; // Updated import
import { chatWithAgriData, type ChatMessage } from '@/ai/flows/chat-with-agri-data-flow';
import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bot, Send, Loader2, AlertCircle, User } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

interface AIInsightsBoxProps {
  analyzedYieldData: ProvinceYieldAnalysis[];
  allHistoricalYieldData: RiceYield[];
  consumptionData: RegionConsumptionAnalysis[];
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

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('div');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [chatMessages]);

  useEffect(() => {
    const hasYieldData = analyzedYieldData && analyzedYieldData.length > 0;
    const hasConsumptionData = consumptionData && consumptionData.length > 0;

    if (!hasYieldData && !hasConsumptionData) {
      setSummary("No agricultural data available to summarize at the moment. Please wait for data to load.");
      setIsLoadingSummary(false);
      setSummaryError(null);
      return;
    }

    const fetchSummary = async () => {
      setIsLoadingSummary(true);
      setSummaryError(null);
      try {
        // Ensure data passed is an array, even if empty, to match flow's optional array type
        const yieldDataForAISummary = (analyzedYieldData || []).map(item => ({
          ...item,
          yield2022: item.yield2022 === undefined ? null : item.yield2022,
        }));
        const consumptionDataForAISummary = consumptionData || [];

        const result = await summarizeAgriData({ 
          tableData: yieldDataForAISummary,
          consumptionData: consumptionDataForAISummary
        });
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
  }, [analyzedYieldData, consumptionData]); // Added consumptionData dependency

  const handleSendMessage = async () => {
    if (!currentUserInput.trim()) return;

    // Defensive checks: ensure data arrays are actually arrays before proceeding
    const currentYieldAnalysis = Array.isArray(analyzedYieldData) ? analyzedYieldData : [];
    const currentHistoricalYield = Array.isArray(allHistoricalYieldData) ? allHistoricalYieldData : [];
    const currentConsumptionData = Array.isArray(consumptionData) ? consumptionData : [];
    
    const newUserMessage: ChatMessage = { role: 'user', content: currentUserInput.trim() };
    setChatMessages(prev => [...prev, newUserMessage]);
    const currentQuery = currentUserInput.trim();
    setCurrentUserInput('');
    setIsLoadingChatResponse(true);
    setChatError(null);

    try {
      const yieldAnalysisForAI = currentYieldAnalysis.map(item => ({
        ...item,
        yield2022: item.yield2022 === undefined ? null : item.yield2022,
      }));
      
      const inputForFlow = {
        currentUserQuery: currentQuery,
        chatHistory: chatMessages, // Pass current chatMessages which now includes the latest user message
        latestYieldAnalysis: yieldAnalysisForAI,
        allHistoricalYieldData: currentHistoricalYield,
        regionConsumptionData: currentConsumptionData,
      };

      const result = await chatWithAgriData(inputForFlow);
      setChatMessages(prev => [...prev, { role: 'assistant', content: result.aiResponse }]);
    } catch (error: any) {
      console.error("Error fetching AI chat response:", error);
      setChatError("AI failed to respond. Please try again.");
      // Optionally, add a system message to chatMessages about the error
      // setChatMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't process that. Please try again." }]);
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
  const summaryPromptText = "Quick summaries of provincial rice yield trends & regional consumption data.";

  return (
    <Card className="flex flex-col h-full w-full shadow-none border-none rounded-none"> 
      <CardHeader className="pt-4 pb-2 px-4 border-b">
        <CardTitle className="flex items-center text-lg">
          <Bot className="mr-2 h-5 w-5 text-primary" />
          AI-Powered Insights & Chat
        </CardTitle>
        <CardDescription className="text-xs">
          {summaryPromptText}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 space-y-3 flex-1 overflow-y-auto">
        <div>
          <h3 className="text-base font-semibold mb-1.5 text-foreground/90">Data Summary</h3>
          {isLoadingSummary && (
            <div className="flex items-center space-x-2 text-muted-foreground text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating summary...</span>
            </div>
          )}
          {summaryError && (
            <div className="flex items-center space-x-2 text-destructive text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{summaryError}</span>
            </div>
          )}
          {summary && !isLoadingSummary && !summaryError && (
            <div className="p-2.5 bg-muted/50 rounded-md text-sm whitespace-pre-line">
              {summary}
            </div>
          )}
        </div>

        <div className="border-t pt-3">
          <h3 className="text-base font-semibold mb-1.5 text-foreground/90">Chat with AgriData AI</h3>
           <ScrollArea className="h-[200px] w-full rounded-md border p-2.5 mb-2.5 bg-muted/20" ref={scrollAreaRef}>
            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={cn(
                  "mb-2.5 p-2.5 rounded-lg text-sm flex gap-x-2 items-start",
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
                 <div className="flex items-center space-x-2 text-muted-foreground p-2 justify-start text-sm">
                    <Bot className="h-5 w-5 shrink-0 text-primary animate-pulse" />
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI is thinking...</span>
                </div>
            )}
            {chatMessages.length === 0 && !isLoadingChatResponse && (
                 noDataToChat ?
                 <p className="text-muted-foreground text-center py-10 text-sm">No data available to chat about.</p> :
                 <p className="text-muted-foreground text-center py-10 text-sm">Ask about yield or consumption data to start the chat.</p>
            )}
          </ScrollArea>
          {chatError && (
            <div className="flex items-center space-x-2 text-destructive mb-2 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{chatError}</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 border-t">
        <div className="flex items-start gap-2 w-full">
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
              className="h-auto py-2.5 px-3" 
            >
              <Send className="h-4 w-4" /> 
            </Button>
          </div>
      </CardFooter>
    </Card>
  );
}
