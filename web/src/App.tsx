import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

interface Product {
  id_producto: number;
  nombre: string;
  descripcion: string;
  precio: string;
  stock: number;
}

interface CartItem {
  id_detalle_carrito: number;
  cantidad: number;
  Productos: Product | null;
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [token, setToken] = useState("");
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");
  const [productError, setProductError] = useState("");
  const [loading, setLoading] = useState(true);
  const [registerMode, setRegisterMode] = useState(false);

  // Cargar productos
  async function loadProducts() {
    setLoading(true);
    setProductError("");

    try {
      const response = await fetch(`${API}/products`);

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Respuesta de productos inválida");
      }

      setProducts(data);
      console.log("Productos cargados:", data);
    } catch (error) {
      console.error(error);
      setProductError("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  // Cargar carrito
  async function loadCart(accessToken: string) {
    try {
      const response = await fetch(`${API}/cart`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Error al cargar carrito");
        return;
      }

      setCart(data.items ?? []);
      setTotal(Number(data.total ?? 0));
    } catch {
      setMessage("Error de conexión con el carrito");
    }
  }

  // Registro e inicio de sesión
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    try {
      const endpoint = registerMode ? "register" : "login";

      const body = registerMode
        ? {
            first_name: firstName,
            last_name: lastName,
            email,
            password,
          }
        : {
            email,
            password,
          };

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Error de autenticación");
        return;
      }

      if (registerMode) {
        setMessage("Cuenta creada. Ahora inicia sesión.");
        setRegisterMode(false);
      } else {
        setToken(data.access_token);
        setUser(data.user.first_name);
        setMessage("Sesión iniciada correctamente");

        await loadProducts();
        await loadCart(data.access_token);
      }

      setPassword("");
    } catch {
      setMessage("No se pudo conectar con la API");
    }
  }

  // Agregar producto al carrito
  async function addToCart(productId: number) {
    if (!token) {
      setMessage("Debes iniciar sesión primero");
      return;
    }

    try {
      const response = await fetch(`${API}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id_producto: productId,
          cantidad: 1,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Error al agregar producto");
        return;
      }

      setMessage("Producto agregado al carrito");

      await loadCart(token);
    } catch {
      setMessage("Error de conexión");
    }
  }

  // Eliminar producto del carrito
  async function removeFromCart(id: number) {
    try {
      const response = await fetch(`${API}/cart/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Error al eliminar");
        return;
      }

      setMessage("Producto eliminado");

      await loadCart(token);
    } catch {
      setMessage("Error de conexión");
    }
  }

  // Cerrar sesión
  function logout() {
    setToken("");
    setUser("");
    setCart([]);
    setTotal(0);
    setMessage("Sesión cerrada");
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <h1>Tienda Web</h1>

          {token && (
            <div className="session">
              <span className="session-name">Hola, {user}</span>

              <button className="secondary" onClick={logout}>
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="container">
        {!token && (
          <form className="login-form" onSubmit={handleSubmit}>
            <h2>{registerMode ? "Crear cuenta" : "Iniciar sesión"}</h2>

            {registerMode && (
              <>
                <input
                  placeholder="Nombre"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />

                <input
                  placeholder="Apellido"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </>
            )}

            <input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit">
              {registerMode ? "Registrarme" : "Ingresar"}
            </button>

            <button
              type="button"
              className="secondary"
              onClick={() => setRegisterMode(!registerMode)}
            >
              {registerMode ? "Ya tengo cuenta" : "Crear una cuenta"}
            </button>
          </form>
        )}

        {message && (
          <p className="message" role="status">
            {message}
          </p>
        )}

        <div className={token ? "shop has-cart" : "shop"}>
          <section className="catalog">
            <h2 className="catalog-title">Catálogo de productos</h2>

            {loading && <p className="state-text">Cargando productos...</p>}

            {productError && (
              <div className="state-box">
                <p>{productError}</p>
                <button onClick={loadProducts}>Volver a cargar</button>
              </div>
            )}

            {!loading && !productError && products.length === 0 && (
              <p className="state-text">No hay productos disponibles.</p>
            )}

            <div className="products">
              {products.map((product) => (
                <div className="product" key={product.id_producto}>
                  <div className="product-mark" aria-hidden="true">
                    {product.nombre.charAt(0).toUpperCase()}
                  </div>

                  <div className="product-info">
                    <h2>{product.nombre}</h2>
                    <p>{product.descripcion}</p>
                  </div>

                  <div className="product-meta">
                    <h3>L {Number(product.precio).toFixed(2)}</h3>
                    <p className={product.stock <= 5 ? "stock low" : "stock"}>
                      Disponibles: {product.stock}
                    </p>
                  </div>

                  <button
                    disabled={!token || product.stock <= 0}
                    onClick={() => addToCart(product.id_producto)}
                  >
                    Agregar al carrito
                  </button>
                </div>
              ))}
            </div>
          </section>

          {token && (
            <aside className="cart">
              <h2>Mi carrito de compras</h2>

              {cart.length === 0 && (
                <p className="state-text">Tu carrito está vacío.</p>
              )}

              {cart.map((item) => (
                <div className="cart-item" key={item.id_detalle_carrito}>
                  <div>
                    <h3>
                      {item.Productos?.nombre ?? "Producto no disponible"}
                    </h3>

                    <p>Cantidad: {item.cantidad}</p>

                    <p>
                      Subtotal: L{" "}
                      {(
                        Number(item.Productos?.precio ?? 0) * item.cantidad
                      ).toFixed(2)}
                    </p>
                  </div>

                  <button
                    className="delete-button"
                    onClick={() => removeFromCart(item.id_detalle_carrito)}
                  >
                    Eliminar
                  </button>
                </div>
              ))}

              <h2 className="total">Total: L {total.toFixed(2)}</h2>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}

export default App;