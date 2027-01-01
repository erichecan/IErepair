export default function ShopFAQ({ category }: { category: string }) {
  const noun = category.toLowerCase();
  const pairs = [
    [`Can I collect ${noun} from a local shop?`, "Product pages show the stock each shop reports. Submit a collection request and wait for that shop to confirm the item is ready before travelling."],
    ["How do I check that an accessory fits my device?", "Match the exact model name and generation on the product page with your device settings. If the listing does not identify your model clearly, contact a shop before ordering."],
    ["Can I collect an online order today?", "The selected shop confirms the collection time after checking its stock. The website does not promise same-hour collection unless a product listing says so."],
    ["What happens if the item is unavailable?", "The shop will contact you about the order. Do not travel until you receive a ready confirmation."],
    ["Can a shop install a screen protector or accessory?", "Ask the selected shop about fitting when you submit your collection request. The shop can confirm the service and any charge."],
    ["How do returns and warranty cover work?", "The shop handling your order can confirm the applicable return and warranty terms for the specific item. Your statutory consumer rights continue to apply."],
    ["Can I get help with a phone repair as well?", "Yes. View repair services and request an appointment with a local shop from the repair page."],
  ];
  return (
    <section className="shop-faq-section">
      <div className="shop-faq-heading"><span>SHOPPING HELP</span><h2>Frequently asked questions</h2><p>Clear answers before you choose {noun} or collect an order.</p></div>
      <div className="shop-faq-list">
        {pairs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: pairs.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
      }).replace(/</g, "\\u003c") }} />
    </section>
  );
}
