import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DeliveryAddressForm, {
  type DeliveryAddress,
} from "@/components/DeliveryAddressForm";
import CouponInput from "@/components/cart/CouponInput";

type DeliveryZoneRow = {
  id: string;
  zone_name: string;
  cep_prefix: string;
  minimum_order: number;
  active?: boolean;
};

type DeliveryZone = DeliveryZoneRow & {
  delivery_fee: number;
};

type DeliverySchedule = {
  weekday: number;
  window: string;
};

type DeliveryDateOption = {
  value: string;
  label: string;
};

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER ?? "5511999999999";
const MVP_MINIMUM_ORDER = 49.9;

const deliveryFees: Record<string, number> = {
  Centro: 7,
  "Zona Norte": 8,
  "Zona Leste": 9,
  "Zona Sul": 8,
  "Zona Oeste": 10,
};

const deliverySchedule: Record<string, DeliverySchedule> = {
  Centro: { weekday: 2, window: "14h às 18h" },
  "Zona Norte": { weekday: 2, window: "14h às 18h" },
  "Zona Leste": { weekday: 3, window: "14h às 18h" },
  "Zona Sul": { weekday: 4, window: "14h às 18h" },
  "Zona Oeste": { weekday: 5, window: "14h às 18h" },
};

const formatMoney = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const formatDateValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const generateDeliveryDates = (zoneName: string): DeliveryDateOption[] => {
  const schedule = deliverySchedule[zoneName];

  if (!schedule) return [];

  const today = new Date();
  const dates: DeliveryDateOption[] = [];

  for (let i = 1; dates.length < 4 && i <= 35; i++) {
    const next = new Date();
    next.setDate(today.getDate() + i);

    if (next.getDay() === schedule.weekday) {
      dates.push({
        value: formatDateValue(next),
        label: next.toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
        }),
      });
    }
  }

  return dates;
};

const CartPage = () => {
  const { items, removeItem, updateQuantity, total, clearCart } = useCart();

  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>({
    full_name: "",
    phone: "",
    address: "",
    number: "",
    complement: "",
    cep: "",
  });

  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [cepChecked, setCepChecked] = useState(false);
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone | null>(null);
  const [deliveryDates, setDeliveryDates] = useState<DeliveryDateOption[]>([]);
  const [selectedDeliveryDate, setSelectedDeliveryDate] = useState("");
  const [acceptedDelivery, setAcceptedDelivery] = useState(false);

  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const subtotal = Math.max(0, total - discount);
  const deliveryFee = deliveryZone?.delivery_fee ?? 0;
  const finalTotal = subtotal + deliveryFee;
  const schedule = deliveryZone ? deliverySchedule[deliveryZone.zone_name] : null;

  const addressComplete =
    deliveryAddress.full_name.trim() &&
    deliveryAddress.phone.trim() &&
    deliveryAddress.address.trim() &&
    deliveryAddress.number.trim() &&
    deliveryAddress.cep.trim();

  const belowMinimum =
    !!deliveryZone && subtotal < Number(deliveryZone.minimum_order);

  const canFinish =
    !!deliveryZone &&
    !!addressComplete &&
    !!selectedDeliveryDate &&
    acceptedDelivery &&
    !belowMinimum;

  const loadZones = useCallback(async () => {
    const { data, error } = await supabase
      .from("delivery_zones")
      .select("id, zone_name, cep_prefix, minimum_order, active")
      .eq("active", true);

    if (error) {
      toast.error("Erro ao carregar regiões de entrega.");
      return [];
    }

    const mappedZones: DeliveryZone[] = (data ?? []).map((zone) => ({
      ...zone,
      minimum_order: MVP_MINIMUM_ORDER,
      delivery_fee: deliveryFees[zone.zone_name] ?? 8,
    }));

    setZones(mappedZones);
    return mappedZones;
  }, []);

  const checkCep = useCallback(
    async (cepValue: string) => {
      const cleanCep = cepValue.replace(/\D/g, "");

      setCepChecked(false);
      setDeliveryZone(null);
      setDeliveryDates([]);
      setSelectedDeliveryDate("");
      setAcceptedDelivery(false);

      if (cleanCep.length < 8) {
        toast.error("Digite um CEP válido com 8 números.");
        return;
      }

      const loadedZones = zones.length > 0 ? zones : await loadZones();

      const sortedZones = [...loadedZones].sort(
        (a, b) =>
          b.cep_prefix.replace(/\D/g, "").length -
          a.cep_prefix.replace(/\D/g, "").length
      );

      const foundZone =
        sortedZones.find((zone) =>
          cleanCep.startsWith(zone.cep_prefix.replace(/\D/g, ""))
        ) ?? null;

      setCepChecked(true);

      if (!foundZone) {
        toast.error("Ainda não entregamos nessa região.");
        return;
      }

      setDeliveryZone(foundZone);
      setDeliveryDates(generateDeliveryDates(foundZone.zone_name));

      toast.success(`Entrega disponível para ${foundZone.zone_name}`);
    },
    [zones, loadZones]
  );

  const handleCepChange = (cep: string) => {
    setDeliveryZone(null);
    setCepChecked(false);
    setDeliveryDates([]);
    setSelectedDeliveryDate("");
    setAcceptedDelivery(false);

    const cleanCep = cep.replace(/\D/g, "");

    if (cleanCep.length === 8) {
      checkCep(cep);
    }
  };

  const handleVerifyCep = () => {
    checkCep(deliveryAddress.cep);
  };

  const handleFinishOrder = async () => {
    if (!canFinish || !deliveryZone) {
      toast.error("Complete os dados de entrega antes de finalizar.");
      return;
    }

    setIsProcessing(true);

    try {
      const selectedDateLabel =
        deliveryDates.find((date) => date.value === selectedDeliveryDate)
          ?.label ?? selectedDeliveryDate;

      const fullAddress = `${deliveryAddress.full_name} | ${deliveryAddress.phone} | ${deliveryAddress.address}, ${deliveryAddress.number}${
        deliveryAddress.complement ? `, ${deliveryAddress.complement}` : ""
      } | CEP: ${deliveryAddress.cep} | Entrega: ${selectedDateLabel} | Janela: ${
        schedule?.window ?? ""
      }`;

      const cleanCep = deliveryAddress.cep.replace(/\D/g, "");
      const streetAddress = [
        deliveryAddress.address,
        deliveryAddress.number,
        deliveryAddress.complement,
      ].filter(Boolean).join(", ");

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_name:    deliveryAddress.full_name,
          customer_phone:   deliveryAddress.phone,
          customer_address: streetAddress,
          customer_cep:     cleanCep,
          delivery_address: fullAddress,
          cep:              cleanCep,
          delivery_zone:    deliveryZone.zone_name,
          total:            finalTotal,
          status:           "pending" as const,
          payment_status:   "pending",
          user_id:          null,
        })
        .select()
        .single();

      if (orderError) {
        console.error("Erro no insert de orders:", {
          message: orderError.message,
          details: orderError.details,
          hint:    orderError.hint,
          code:    orderError.code,
        });
        throw orderError;
      }

      const orderItems = items.map((item) => ({
        order_id:   order.id,
        product_id: item.product_id,
        name:       item.name,
        price:      item.price,
        quantity:   item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) {
        console.error("Erro no insert de order_items:", {
          message: itemsError.message,
          details: itemsError.details,
          hint:    itemsError.hint,
          code:    itemsError.code,
        });
        throw itemsError;
      }

      const message = encodeURIComponent(
        `Olá! Novo pedido Urban Life 🌱\n\nCliente: ${
          deliveryAddress.full_name
        }\nTelefone: ${deliveryAddress.phone}\nEndereço: ${
          deliveryAddress.address
        }, ${deliveryAddress.number}${
          deliveryAddress.complement ? `, ${deliveryAddress.complement}` : ""
        }\nCEP: ${deliveryAddress.cep}\nRegião: ${
          deliveryZone.zone_name
        }\nEntrega: ${selectedDateLabel}\nHorário: ${
          schedule?.window ?? ""
        }\n\nItens:\n${items
          .map(
            (item) =>
              `- ${item.quantity}x ${item.name} (${formatMoney(item.price)})`
          )
          .join("\n")}\n\nTotal: ${formatMoney(finalTotal)}`
      );

      clearCart();
      toast.success("Pedido registrado com sucesso!");

      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    } catch (error: unknown) {
      const err = error as { message?: string; details?: string; hint?: string; code?: string };
      console.error("Erro ao finalizar pedido:", {
        message: err?.message,
        details: err?.details,
        hint:    err?.hint,
        code:    err?.code,
      });
      toast.error("Erro ao finalizar pedido. Tente novamente.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />

        <main className="flex-1 container py-20 flex flex-col items-center justify-center text-center">
          <ShoppingCart
            className="h-16 w-16 text-muted-foreground mb-6"
            aria-hidden="true"
          />

          <h1 className="font-display text-3xl font-bold text-foreground mb-3">
            Sua cesta está vazia
          </h1>

          <p className="text-muted-foreground mb-8">
            Escolha uma cesta da semana e apoie produtores locais.
          </p>

          <Link to="/producers">
            <Button>Ver produtores</Button>
          </Link>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-10">
        <h1 className="font-display text-3xl font-bold text-foreground mb-8">
          Finalizar Pedido
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <section className="lg:col-span-2 space-y-4" aria-label="Itens do pedido">
            {items.map((item) => (
              <article
                key={item.product_id}
                className="flex gap-4 p-4 rounded-2xl border border-border bg-card"
              >
                <img
                  src={item.image_url}
                  alt={`Imagem de ${item.name}`}
                  className="h-24 w-24 rounded-xl object-cover bg-muted"
                />

                <div className="flex-1">
                  <h2 className="font-display font-semibold text-foreground">
                    {item.name}
                  </h2>

                  <p className="text-xs text-muted-foreground">
                    Produtor: {item.producer_name}
                  </p>

                  <p className="text-sm font-semibold mt-2">
                    {formatMoney(item.price)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(item.product_id)}
                    aria-label={`Remover ${item.name} do carrinho`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        updateQuantity(item.product_id, item.quantity - 1)
                      }
                      aria-label={`Diminuir quantidade de ${item.name}`}
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    </Button>

                    <span className="w-6 text-center text-sm">
                      {item.quantity}
                    </span>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        updateQuantity(item.product_id, item.quantity + 1)
                      }
                      aria-label={`Aumentar quantidade de ${item.name}`}
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}

            <aside className="flex items-center gap-3 p-4 rounded-2xl bg-primary/5 border border-primary/10">
              <Heart className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="text-sm text-foreground">
                Sua compra fortalece a agricultura local e apoia produtores da
                sua região.
              </p>
            </aside>
          </section>

          <aside className="space-y-6" aria-label="Resumo e entrega">
            <section className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-display text-lg font-semibold mb-4">
                Resumo
              </h2>

              <div className="flex justify-between text-sm mb-2">
                <span>Subtotal</span>
                <span>{formatMoney(total)}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-sm text-primary mb-2">
                  <span>Desconto</span>
                  <span>-{formatMoney(discount)}</span>
                </div>
              )}

              {deliveryZone && (
                <div className="flex justify-between text-sm mb-2">
                  <span>Frete</span>
                  <span>{formatMoney(deliveryFee)}</span>
                </div>
              )}

              <div className="border-t border-border pt-3 mt-3 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatMoney(finalTotal)}</span>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4">
              <CouponInput
                subtotal={total}
                appliedCode={couponCode}
                discount={discount}
                onApply={(code, value) => {
                  setCouponCode(code);
                  setDiscount(value);
                }}
                onRemove={() => {
                  setCouponCode(null);
                  setDiscount(0);
                }}
              />
            </section>

            <DeliveryAddressForm
              onAddressChange={setDeliveryAddress}
              onCepChange={handleCepChange}
            />

            <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleVerifyCep}
              >
                Verificar CEP
              </Button>

              {cepChecked && !deliveryZone && (
                <div className="flex gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  Ainda não entregamos nessa região.
                </div>
              )}

              {deliveryZone && schedule && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2">
                  <div className="flex items-center gap-2 font-medium">
                    <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                    Entrega disponível
                  </div>

                  <p className="text-sm">📍 {deliveryZone.zone_name}</p>
                  <p className="text-sm">🚚 Frete: {formatMoney(deliveryFee)}</p>
                  <p className="text-sm">
                    🧺 Pedido mínimo:{" "}
                    {formatMoney(Number(deliveryZone.minimum_order))}
                  </p>
                  <p className="text-sm">🕒 Janela: {schedule.window}</p>
                </div>
              )}

              {belowMinimum && deliveryZone && (
                <div className="flex gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  O pedido mínimo para essa região é{" "}
                  {formatMoney(Number(deliveryZone.minimum_order))}.
                </div>
              )}

              {deliveryDates.length > 0 && (
                <fieldset>
                  <legend className="flex items-center gap-2 mb-3 font-medium">
                    <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                    Escolha a data da entrega
                  </legend>

                  <div className="space-y-2">
                    {deliveryDates.map((date) => (
                      <label
                        key={date.value}
                        className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer ${
                          selectedDeliveryDate === date.value
                            ? "border-primary bg-primary/5"
                            : "border-border"
                        }`}
                      >
                        <input
                          type="radio"
                          name="deliveryDate"
                          value={date.value}
                          checked={selectedDeliveryDate === date.value}
                          onChange={(event) =>
                            setSelectedDeliveryDate(event.target.value)
                          }
                        />
                        <span className="text-sm capitalize">{date.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {deliveryZone && (
                <label className="flex items-start gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={acceptedDelivery}
                    onChange={(event) =>
                      setAcceptedDelivery(event.target.checked)
                    }
                    className="mt-1"
                  />
                  <span>
                    Li e entendi o dia, horário e condições da entrega da minha
                    região.
                  </span>
                </label>
              )}

              {canFinish && (
                <div className="flex items-center gap-2 text-sm text-primary">
                  <CheckCircle className="h-4 w-4" aria-hidden="true" />
                  Tudo pronto para finalizar.
                </div>
              )}
            </section>

            <Button
              type="button"
              className="w-full"
              size="lg"
              disabled={!canFinish || isProcessing}
              onClick={handleFinishOrder}
            >
              {isProcessing ? "Finalizando..." : "Finalizar Pedido"}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Pagamento via Pix ou cartão após confirmação do pedido.
            </p>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CartPage;