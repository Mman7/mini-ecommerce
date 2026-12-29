import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.ts";
import userRoute from "./modules/user/user.routes.ts";
import productRoutes from "./modules/product/product.route.ts";
import cartRoutes from "./modules/cart/cart.route.ts";
import categoryRoutes from "./modules/category/category.route.ts";
import inventoryRoutes from "./modules/inventory/inventory.route.ts";
import orderRoutes from "./modules/order/order.route.ts";
import adminRoute from "./modules/admin/admin.route.ts";
import favouriteRoutes from "./modules/favourite/favourite.routes.ts";
import paymentRoutes from "./modules/payment/payment.route.ts";

// Main router to aggregate all sub-routers
const mainRouter: Router = Router();

// Mount auth routes under /auth
//
mainRouter.use("/auth", authRoutes);
mainRouter.use("/users", userRoute);
mainRouter.use("/products", productRoutes);
mainRouter.use("/carts", cartRoutes);
mainRouter.use("/categories", categoryRoutes);
mainRouter.use("/inventory", inventoryRoutes);
mainRouter.use("/orders", orderRoutes);
mainRouter.use("/admin", adminRoute);
mainRouter.use("/favourites", favouriteRoutes);
mainRouter.use("/payments", paymentRoutes);

export default mainRouter;
