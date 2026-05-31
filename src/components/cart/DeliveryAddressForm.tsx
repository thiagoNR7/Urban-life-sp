import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin } from "lucide-react";

export interface DeliveryAddress {
  full_name: string;
  phone: string;
  address: string;
  cep: string;
}

interface DeliveryAddressFormProps {
  onAddressChange: (address: DeliveryAddress) => void;
  onCepChange: (cep: string) => void;
}

const DeliveryAddressForm = ({ onAddressChange, onCepChange }: DeliveryAddressFormProps) => {
  const [form, setForm] = useState<DeliveryAddress>({
    full_name: "",
    phone: "",
    address: "",
    cep: "",
  });

  const updateField = (field: keyof DeliveryAddress, value: string) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    onAddressChange(updated);
    if (field === "cep") onCepChange(value);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="h-4 w-4 text-primary" />
        <h3 className="font-display text-sm font-semibold text-foreground">Endereço de entrega</h3>
      </div>
      <div className="space-y-3">
        <div>
          <Label className="text-xs">Nome completo</Label>
          <Input
            value={form.full_name}
            onChange={(e) => updateField("full_name", e.target.value)}
            placeholder="Seu nome"
            className="mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Telefone</Label>
          <Input
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="(11) 99999-9999"
            maxLength={15}
            className="mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Endereço completo</Label>
          <Input
            value={form.address}
            onChange={(e) => updateField("address", e.target.value)}
            placeholder="Rua, número, complemento, bairro"
            className="mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">CEP</Label>
          <Input
            value={form.cep}
            onChange={(e) => updateField("cep", e.target.value)}
            placeholder="00000-000"
            maxLength={9}
            className="mt-1"
          />
        </div>
      </div>
    </div>
  );
};

export default DeliveryAddressForm;
