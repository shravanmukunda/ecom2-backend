import swaggerJSDoc from "swagger-jsdoc";
import path from "path";

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "E-Commerce API",
      version: "1.0.0",
      description:
        "Comprehensive e-commerce backend — auth, products, cart, checkout, orders, payments and admin."
    },
    servers: [{ url: "/", description: "Current server" }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token"
        }
      },
      schemas: {
        // ── Shared primitives ────────────────────────────────────────────────
        PaginationMeta: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
            totalPages: { type: "integer" }
          }
        },
        Error: {
          type: "object",
          properties: { message: { type: "string" } }
        },
        // ── Auth ─────────────────────────────────────────────────────────────
        RegisterRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "user@example.com" },
            password: { type: "string", minLength: 6, example: "secret123" }
          }
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "user@example.com" },
            password: { type: "string", example: "secret123" }
          }
        },
        AuthResponse: {
          type: "object",
          properties: { token: { type: "string" } }
        },
        // ── Product ──────────────────────────────────────────────────────────
        Product: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            description: { type: "string", nullable: true },
            price: { type: "number", format: "float" },
            stock: { type: "integer" },
            createdAt: { type: "string", format: "date-time" },
            variants: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductVariant" }
            },
            images: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductImage" }
            }
          }
        },
        ProductVariant: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            productId: { type: "string", format: "uuid" },
            name: { type: "string" },
            sku: { type: "string" },
            price: { type: "number" },
            stock: { type: "integer" },
            createdAt: { type: "string", format: "date-time" }
          }
        },
        ProductImage: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            productId: { type: "string", format: "uuid" },
            url: { type: "string", format: "uri" },
            altText: { type: "string", nullable: true },
            position: { type: "integer" },
            createdAt: { type: "string", format: "date-time" }
          }
        },
        CreateProductRequest: {
          type: "object",
          required: ["name", "price", "stock"],
          properties: {
            name: { type: "string", example: "Running Shoes" },
            description: { type: "string", example: "Lightweight daily trainers" },
            price: { type: "number", example: 2999 },
            stock: { type: "integer", example: 100 }
          }
        },
        UpdateProductRequest: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            price: { type: "number" },
            stock: { type: "integer" }
          }
        },
        ProductListResponse: {
          allOf: [
            { $ref: "#/components/schemas/PaginationMeta" },
            {
              type: "object",
              properties: {
                items: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Product" }
                }
              }
            }
          ]
        },
        // ── Cart ─────────────────────────────────────────────────────────────
        CartItem: {
          type: "object",
          properties: {
            productId: { type: "string", format: "uuid" },
            quantity: { type: "integer" },
            price: { type: "number" },
            subtotal: { type: "number" }
          }
        },
        Cart: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            items: { type: "array", items: { $ref: "#/components/schemas/CartItem" } },
            total: { type: "number" }
          }
        },
        AddCartItemRequest: {
          type: "object",
          required: ["productId", "quantity"],
          properties: {
            productId: { type: "string", format: "uuid" },
            quantity: { type: "integer", minimum: 1, example: 2 }
          }
        },
        // ── Order ────────────────────────────────────────────────────────────
        OrderStatus: {
          type: "string",
          enum: [
            "PENDING",
            "PENDING_PAYMENT",
            "PAID",
            "PROCESSING",
            "SHIPPED",
            "DELIVERED",
            "FAILED",
            "CANCELLED"
          ]
        },
        OrderItem: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            productId: { type: "string", format: "uuid" },
            quantity: { type: "integer" }
          }
        },
        OrderTimeline: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            status: { $ref: "#/components/schemas/OrderStatus" },
            note: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" }
          }
        },
        Order: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            userId: { type: "string", format: "uuid" },
            status: { $ref: "#/components/schemas/OrderStatus" },
            items: { type: "array", items: { $ref: "#/components/schemas/OrderItem" } },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        },
        CreateOrderRequest: {
          type: "object",
          required: ["items"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["productId", "quantity"],
                properties: {
                  productId: { type: "string", format: "uuid" },
                  quantity: { type: "integer", minimum: 1 }
                }
              }
            }
          }
        },
        // ── Payment ──────────────────────────────────────────────────────────
        PaymentStatus: {
          type: "string",
          enum: ["CREATED", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"]
        },
        PaymentIntentRequest: {
          type: "object",
          required: ["orderId"],
          properties: { orderId: { type: "string", format: "uuid" } }
        },
        PaymentIntentResponse: {
          type: "object",
          properties: {
            razorpayOrderId: { type: "string" },
            amount: { type: "number" },
            currency: { type: "string", example: "INR" }
          }
        },
        // ── User ─────────────────────────────────────────────────────────────
        UserRole: { type: "string", enum: ["CUSTOMER", "ADMIN"] },
        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            email: { type: "string", format: "email" },
            role: { $ref: "#/components/schemas/UserRole" },
            isActive: { type: "boolean" },
            lastLoginAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" }
          }
        },
        UserListResponse: {
          allOf: [
            { $ref: "#/components/schemas/PaginationMeta" },
            {
              type: "object",
              properties: {
                items: { type: "array", items: { $ref: "#/components/schemas/User" } }
              }
            }
          ]
        },
        // ── Analytics ────────────────────────────────────────────────────────
        DashboardAnalytics: {
          type: "object",
          properties: {
            users: {
              type: "object",
              properties: {
                total: { type: "integer" },
                active: { type: "integer" }
              }
            },
            orders: {
              type: "object",
              properties: {
                total: { type: "integer" },
                paid: { type: "integer" },
                conversionRate: { type: "number", description: "Percentage" },
                byStatus: {
                  type: "object",
                  additionalProperties: { type: "integer" }
                }
              }
            },
            revenue: {
              type: "object",
              properties: { total: { type: "number" } }
            },
            topSellingProducts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  productId: { type: "string" },
                  name: { type: "string" },
                  price: { type: "number" },
                  totalSold: { type: "integer" }
                }
              }
            }
          }
        },
        RevenueTrendItem: {
          type: "object",
          properties: {
            date: { type: "string", format: "date" },
            revenue: { type: "number" }
          }
        },
        SalesTrendItem: {
          type: "object",
          properties: {
            date: { type: "string", format: "date" },
            totalOrders: { type: "integer" },
            paidOrders: { type: "integer" },
            conversionRate: { type: "number" }
          }
        },
        TopProduct: {
          type: "object",
          properties: {
            productId: { type: "string" },
            name: { type: "string" },
            price: { type: "number" },
            stock: { type: "integer" },
            totalSold: { type: "integer" },
            totalOrders: { type: "integer" },
            revenue: { type: "number" }
          }
        }
      }
    },
    tags: [
      { name: "Auth", description: "Registration and login" },
      { name: "Products", description: "Public product catalogue" },
      { name: "Cart", description: "Shopping cart management" },
      { name: "Checkout", description: "Idempotent checkout flow" },
      { name: "Orders", description: "Order management" },
      { name: "Payments", description: "Razorpay payment flow" },
      { name: "Admin — Products", description: "Admin product CRUD, variants and images" },
      { name: "Admin — Orders", description: "Admin order management and timeline" },
      { name: "Admin — Users", description: "Admin user management and activity" },
      { name: "Admin — Analytics", description: "Revenue, sales trends and top products" }
    ]
  },
  // Scan all route files for JSDoc @swagger annotations
  apis: [
    path.join(__dirname, "../modules/**/*.routes.ts"),
    path.join(__dirname, "../modules/**/*.routes.js")
  ]
};

export const swaggerSpec = swaggerJSDoc(options);
