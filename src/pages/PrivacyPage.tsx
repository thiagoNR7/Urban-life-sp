import Header from "@/components/Header";
import Footer from "@/components/Footer";

const PrivacyPage = () => (
  <div className="min-h-screen flex flex-col">
    <Header />
    <main className="flex-1 container py-12 max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-foreground mb-8">Política de Privacidade</h1>

      <div className="prose prose-sm text-muted-foreground space-y-6">
        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">1. Dados Coletados</h2>
          <p>Coletamos as seguintes informações: nome, email, telefone, endereço de entrega e CEP. Esses dados são necessários para o processamento de pedidos e entregas.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">2. Uso dos Dados</h2>
          <p>Seus dados pessoais são utilizados exclusivamente para: processar pedidos, realizar entregas, comunicar sobre status de pedidos e melhorar nossos serviços.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">3. Compartilhamento</h2>
          <p>Compartilhamos seus dados de entrega apenas com os produtores responsáveis pelo seu pedido e parceiros logísticos. Não vendemos seus dados a terceiros.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">4. Armazenamento e Segurança</h2>
          <p>Seus dados são armazenados em servidores seguros com criptografia. Adotamos medidas técnicas e administrativas para proteger suas informações pessoais.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">5. Seus Direitos (LGPD)</h2>
          <p>Conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você tem direito a: acessar, corrigir, excluir seus dados pessoais, solicitar portabilidade e revogar consentimento a qualquer momento.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">6. Cookies</h2>
          <p>Utilizamos cookies essenciais para o funcionamento da plataforma, como manutenção de sessão e preferências. Não utilizamos cookies de rastreamento para publicidade.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">7. Contato</h2>
          <p>Para exercer seus direitos ou tirar dúvidas sobre privacidade, entre em contato pelo canal disponível em nossa plataforma.</p>
        </section>
      </div>
    </main>
    <Footer />
  </div>
);

export default PrivacyPage;
