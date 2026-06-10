import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProducerList from "@/components/ProducerList";

const ProducersPage = () => (
  <div className="min-h-screen flex flex-col bg-gray-50">
    <Header />

    <main className="flex-1">
      {/* ── Hero ── */}
      <section className="bg-white border-b border-gray-100">
        <div className="container py-16 md:py-20">
          <h1 className="font-display text-3xl md:text-5xl font-bold text-gray-900 mb-4 leading-tight">
            Produtores Parceiros
          </h1>
          <p className="text-lg text-gray-500 max-w-xl leading-relaxed">
            Conheça as hortas urbanas e produtores que cultivam alimentos frescos para a sua região.
          </p>
        </div>
      </section>

      {/* ── Catalog ── */}
      <div className="container py-12 md:py-16">
        <ProducerList />
      </div>
    </main>

    <Footer />
  </div>
);

export default ProducersPage;
