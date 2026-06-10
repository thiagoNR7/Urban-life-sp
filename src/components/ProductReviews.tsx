import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Star, Send } from "lucide-react";
import { toast } from "sonner";

interface ProductReviewsProps {
  productId: string;
}

const StarRating = ({ rating, onRate, interactive = false }: { rating: number; onRate?: (r: number) => void; interactive?: boolean }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`h-4 w-4 ${star <= rating ? "fill-accent text-accent" : "text-muted-foreground/30"} ${interactive ? "cursor-pointer hover:text-accent" : ""}`}
        onClick={() => interactive && onRate?.(star)}
      />
    ))}
  </div>
);

const ProductReviews = ({ productId }: ProductReviewsProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newRating, setNewRating] = useState(0);
  const [comment, setComment] = useState("");

  const { data: reviews } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const submitReview = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Login necessário");
      if (newRating === 0) throw new Error("Selecione uma nota");

      const { error } = await supabase.from("reviews").insert({
        product_id: productId,
        user_id: user.id,
        rating: newRating,
        comment: comment.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Avaliação enviada! 🌟");
      setNewRating(0);
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const avgRating = reviews?.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const alreadyReviewed = reviews?.some((r) => r.user_id === user?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h4 className="font-display text-sm font-semibold text-foreground">Avaliações</h4>
        {avgRating && (
          <div className="flex items-center gap-1.5">
            <StarRating rating={Math.round(Number(avgRating))} />
            <span className="text-xs text-muted-foreground">
              {avgRating} ({reviews?.length})
            </span>
          </div>
        )}
      </div>

      {/* Submit form */}
      {user && !alreadyReviewed && (
        <div className="p-3 rounded-lg border border-border bg-card space-y-2">
          <StarRating rating={newRating} onRate={setNewRating} interactive />
          <div className="flex gap-2">
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Comentário (opcional)"
              className="flex-1 text-sm bg-transparent border-b border-border focus:outline-none focus:border-primary pb-1"
            />
            <Button
              size="sm"
              variant="ghost"
              disabled={newRating === 0 || submitReview.isPending}
              onClick={() => submitReview.mutate()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Reviews list */}
      {reviews && reviews.length > 0 ? (
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {reviews.slice(0, 5).map((r) => (
            <div key={r.id} className="flex items-start gap-2 text-xs">
              <StarRating rating={r.rating} />
              {r.comment && <p className="text-muted-foreground">{r.comment}</p>}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Sem avaliações ainda.</p>
      )}
    </div>
  );
};

export default ProductReviews;
