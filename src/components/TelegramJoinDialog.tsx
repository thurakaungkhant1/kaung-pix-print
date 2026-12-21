import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TELEGRAM_COMMUNITY_URL } from "@/lib/telegramCommunity";

interface TelegramJoinDialogProps {
  open: boolean;
  onDismiss: () => void;
}

const TelegramJoinDialog = ({ open, onDismiss }: TelegramJoinDialogProps) => (
  <Dialog open={open} onOpenChange={(next) => { if (!next) onDismiss(); }}>
    <DialogContent className="z-[80] w-[calc(100%-2rem)] max-w-sm rounded-3xl border-primary/15 p-7 [&>button:last-child]:rounded-full [&>button:last-child]:bg-muted [&>button:last-child]:p-2 [&>button:last-child]:opacity-100">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Send className="h-8 w-8" aria-hidden="true" />
      </div>
      <DialogHeader className="gap-3 text-center sm:text-center">
        <DialogTitle className="text-xl leading-relaxed">Telegram Group ကို Join လုပ်ထားပါ</DialogTitle>
        <DialogDescription className="leading-7">
          အခက်အခဲများအတွက် အကူအညီရယူနိုင်ဖို့နဲ့ Promotion အသစ်များကို အချိန်နဲ့အမျှ သိရှိနိုင်ဖို့ Kaung Digital Store ရဲ့ Telegram Group ကို ဝင်ထားပါ။
        </DialogDescription>
      </DialogHeader>
      <Button asChild size="lg" className="mt-1 w-full">
        <a href={TELEGRAM_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" onClick={onDismiss}>
          <Send aria-hidden="true" /> Join Telegram Group
        </a>
      </Button>
    </DialogContent>
  </Dialog>
);

export default TelegramJoinDialog;