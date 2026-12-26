export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold">ZAMBIA STORE</h1>
      <p className="text-lg">Boutique de tee-shirts : unis classiques et oversize.</p>
      <p className="text-sm opacity-70">
        Base du projet : catalogue, panier et administration arrivent ensuite.
      </p>
      <a className="underline" href="/admin">
        Administration
      </a>
    </main>
  )
}
