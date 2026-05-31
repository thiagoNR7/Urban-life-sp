import Header from "@/components/Header";
import Footer from "@/components/Footer";

const TermsPage = () => (
  <div className="min-h-screen flex flex-col">
    <Header />
    <main className="flex-1 container py-12 max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-foreground mb-8">Termos de Uso</h1>
      
      <div className="prose prose-sm text-muted-foreground space-y-6">
        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">1. Aceitação dos Termos</h2>
          <p>Ao acessar e usar a plataforma Urban Life, você concorda com estes Termos de Uso. Se não concordar, por favor não utilize nossos serviços.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">2. Descrição do Serviço</h2>
          <p>A Urban Life é uma plataforma que conecta consumidores a produtores locais de alimentos agroecológicos na região metropolitana de São Paulo, facilitando a compra de cestas personalizadas de produtos frescos.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">3. Cadastro e Conta</h2>
          <p>Para realizar compras, é necessário criar uma conta com informações verdadeiras e manter seus dados atualizados. Você é responsável pela segurança de sua senha.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">4. Pedidos e Entregas</h2>
          <p>Os pedidos estão sujeitos à disponibilidade dos produtos e à cobertura da área de entrega. Os prazos de entrega são estimativas e podem variar conforme condições climáticas e logísticas.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">5. Preços e Pagamento</h2>
          <p>Os preços podem variar conforme sazonalidade e disponibilidade. Todos os valores apresentados são em Reais (R$) e incluem impostos aplicáveis.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">6. Cancelamento e Reembolso</h2>
          <p>Pedidos podem ser cancelados antes do início da preparação. Em caso de produtos com defeito ou fora do padrão de qualidade, entre em contato para solicitar reembolso ou substituição.</p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-foreground">7. Contato</h2>
          <p>Para dúvidas sobre estes termos, entre em contato pelo email disponível em nossa página.</p>
        </section>
      </div>
    </main>
    <Footer />
  </div>
);

export default TermsPage;
