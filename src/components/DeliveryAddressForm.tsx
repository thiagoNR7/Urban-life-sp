import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type DeliveryAddress = {
  full_name: string;
  phone: string;
  address: string;
  number: string;
  complement: string;
  cep: string;
};

type DeliveryAddressFormProps = {
  onAddressChange: (address: DeliveryAddress) => void;
  onCepChange?: (cep: string) => void;
};

const DeliveryAddressForm = ({
  onAddressChange,
  onCepChange,
}: DeliveryAddressFormProps) => {
  const [form, setForm] = useState<DeliveryAddress>({
    full_name: "",
    phone: "",
    address: "",
    number: "",
    complement: "",
    cep: "",
  });

  useEffect(() => {
    onAddressChange(form);
  }, [form, onAddressChange]);

  const handleChange = (field: keyof DeliveryAddress, value: string) => {
    const updatedForm = {
      ...form,
      [field]: value,
    };

    setForm(updatedForm);

    if (field === "cep" && onCepChange) {
      onCepChange(value);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      <h2 className="font-display text-lg font-semibold text-foreground">
        Endereço de Entrega
      </h2>

      <div>
        <Label htmlFor="full_name">Nome completo</Label>
        <Input
          id="full_name"
          value={form.full_name}
          onChange={(e) => handleChange("full_name", e.target.value)}
          placeholder="Seu nome completo"
        />
      </div>

      <div>
        <Label htmlFor="phone">Telefone</Label>
        <Input
          id="phone"
          value={form.phone}
          onChange={(e) => handleChange("phone", e.target.value)}
          placeholder="(11) 99999-9999"
        />
      </div>

      <div>
        <Label htmlFor="cep">CEP</Label>
        <Input
          id="cep"
          value={form.cep}
          onChange={(e) => handleChange("cep", e.target.value)}
          placeholder="00000-000"
        />
      </div>

      <div>
        <Label htmlFor="address">Rua / Avenida</Label>
        <Input
          id="address"
          value={form.address}
          onChange={(e) => handleChange("address", e.target.value)}
          placeholder="Rua, avenida, etc."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="number">Número</Label>
          <Input
            id="number"
            value={form.number}
            onChange={(e) => handleChange("number", e.target.value)}
            placeholder="123"
          />
        </div>

        <div>
          <Label htmlFor="complement">Complemento</Label>
          <Input
            id="complement"
            value={form.complement}
            onChange={(e) => handleChange("complement", e.target.value)}
            placeholder="Apto, bloco, casa..."
          />
        </div>
      </div>
    </div>
  );
};

export default DeliveryAddressForm;