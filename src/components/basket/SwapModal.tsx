import { useState } from "react";
import { ArrowLeftRight, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface SwapItem {
  id: string;
  name: string;
  emoji: string;
}

interface SwapModalProps {
  open: boolean;
  currentItem: SwapItem;
  availableItems: SwapItem[];
  onConfirm: (item: SwapItem) => void;
  onClose: () => void;
}

const SwapModal = ({
  open,
  currentItem,
  availableItems,
  onConfirm,
  onClose,
}: SwapModalProps) => {
  const [selected, setSelected] = useState<SwapItem | null>(null);

  const handleConfirm = () => {
    if (!selected) return;
    onConfirm(selected);
    setSelected(null);
  };

  const handleClose = () => {
    setSelected(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ArrowLeftRight className="h-4 w-4 text-primary shrink-0" />
            Trocar produto
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current item */}
          <div className="rounded-xl bg-secondary/50 px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Produto atual
            </p>
            <p className="font-semibold text-foreground">
              {currentItem.emoji} {currentItem.name}
            </p>
          </div>

          {/* Options */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2.5">
              Substituir por:
            </p>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {availableItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border text-left transition-all duration-150 ${
                    selected?.id === item.id
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/40 hover:bg-secondary/40"
                  }`}
                >
                  <span className="text-xl leading-none">{item.emoji}</span>
                  <span className="text-sm font-medium text-foreground">
                    {item.name}
                  </span>
                  {selected?.id === item.id && (
                    <span className="ml-auto text-[11px] font-semibold text-primary">
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="flex gap-2 rounded-xl bg-primary/5 border border-primary/10 px-3 py-2.5">
            <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Produtos frescos podem ser trocados por outros frescos disponíveis
              na semana. Produtos especiais não participam das trocas.
            </p>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="outline" className="flex-1" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            className="flex-1"
            disabled={!selected}
            onClick={handleConfirm}
          >
            Confirmar troca
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SwapModal;
