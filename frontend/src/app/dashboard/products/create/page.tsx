"use client";
import {
  CloudUpload,
  Image as ImageIcon,
  Minus,
  Plus,
  RefreshCw,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, DragEvent, FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import { productApi } from "../../../../api/product.api";
import { categoryApi } from "../../../../api/category.api";
import { toast } from "@/components/ui/toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatYen } from "@/src/lib/currency";

export default function CreateProductPage() {
  const router = useRouter();
  const [productName, setProductName] = useState("");
  const [sku, setSku] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [threshold, setThreshold] = useState("5");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<
    Array<{ categoryId: number; name: string }>
  >([]);
  const [visible, setVisible] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    categoryApi
      .list()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function setImage(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    setImageFile(file);
    setImagePreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setImage(event.target.files?.[0]);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setImage(event.dataTransfer.files?.[0]);
  }

  function generateSku() {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const code = Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0"))
      .join("")
      .slice(0, 6)
      .toUpperCase();
    setSku(`SKU-${code}`);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !productName.trim() ||
      !description.trim() ||
      !price ||
      Number(price) < 0 ||
      !imageFile
    ) {
      setMessage(
        "Name, description, a non-negative price, and a thumbnail image are required.",
      );
      return;
    }
    setSaving(true);
    const formData = new FormData();
    formData.append("name", productName.trim());
    if (slug.trim()) formData.append("slug", slug.trim());
    if (sku.trim()) formData.append("sku", sku.trim());
    formData.append("description", description.trim());
    formData.append("price", price);
    if (category) formData.append("categoryId", category);
    formData.append("stock", stock || "0");
    formData.append("reorderAt", threshold || "0");
    formData.append("thumbnail", imageFile);
    try {
      const createdProduct = await productApi.admin.create(formData);
      toast.add({
        title: "Product created",
        description: `${productName.trim()} was saved successfully.`,
        type: "success",
      });
      router.push(`/dashboard/products/${createdProduct.productId}`);
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Unable to create product.";
      setMessage(description);
      toast.add({
        title: "Product creation failed",
        description,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={(event) => handleSubmit(event)}>
        <div className="mb-6 flex flex-col gap-4 pb-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="meta-font text-text-muted mb-2 flex items-center gap-2 text-xs">
              <Link
                href="/dashboard/products"
                className="hover:text-primary-soft transition"
              >
                Products
              </Link>
              <span>/</span>
              <span className="text-foreground">Create Product</span>
            </div>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
              <h1 className="heading-font text-foreground text-2xl font-semibold sm:text-3xl">
                Create Product
              </h1>
              <p className="text-text-muted text-sm">
                Add a new treasure to your collection.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/products"
              className="meta-font text-text-muted hover:text-foreground flex h-9 items-center rounded-md border border-(--glass-border) px-4 text-xs transition hover:bg-(--glass-bg)"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="meta-font bg-primary hover:bg-primary-soft text-primary-foreground flex h-9 items-center rounded-md px-5 text-xs font-semibold shadow-(--glow) transition"
            >
              {saving ? "Creating..." : "Create Product"}
            </button>
          </div>
        </div>

        {message ? (
          <div className="meta-font bg-surface-2 text-primary-soft mb-5 rounded-md px-4 py-3 text-xs">
            {message}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-6">
            <section className="bg-surface-2 rounded-lg p-5 sm:p-6">
              <SectionTitle title="Basic Information" />
              <div className="space-y-4">
                <Field label="Product Name">
                  <input
                    required
                    value={productName}
                    onChange={(event) => setProductName(event.target.value)}
                    placeholder="e.g. Midnight Sakurajima Plush"
                    className="form-input"
                  />
                </Field>
                <Field label="Public URL" className="md:col-span-2">
                  <div className="flex items-center">
                    <span className="bg-surface-2 text-text-muted rounded-l-md border border-r-0 border-(--glass-border) px-3 py-2.5 text-sm">
                      /products/
                    </span>
                    <input
                      value={slug}
                      onChange={(event) => setSlug(event.target.value)}
                      placeholder="Generated after creation"
                      aria-label="Generated product slug"
                      className="form-input rounded-l-none text-sm"
                    />
                  </div>
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="SKU">
                    <div className="flex items-center gap-2">
                      <input
                        value={sku}
                        onChange={(event) => setSku(event.target.value)}
                        placeholder="PLSH-MDNT-001"
                        className="form-input min-w-0 flex-1 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={generateSku}
                        title="Generate random SKU"
                        aria-label="Generate random SKU"
                        className="text-text-muted hover:text-primary hover:border-primary flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-md border border-(--glass-border) transition"
                      >
                        <RefreshCw size={16} />
                      </button>
                    </div>
                  </Field>
                </div>
              </div>
            </section>

            <section className="bg-surface-2 rounded-lg p-5 sm:p-6">
              <SectionTitle title="Description" />
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Write an enchanting editorial description..."
                rows={6}
                className="form-input resize-y"
              />
            </section>

            <section className="bg-surface-2 rounded-lg p-5 sm:p-6">
              <SectionTitle title="Product Images" />
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className="group bg-surface-2/70 hover:border-primary hover:bg-surface-3 relative flex min-h-56 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-(--outline) p-8 text-center transition"
              >
                {imagePreview ? (
                  <Image
                    src={imagePreview}
                    alt="Product preview"
                    fill
                    className="object-cover opacity-55"
                    unoptimized
                  />
                ) : null}
                <div className="relative z-10 flex flex-col items-center">
                  <span className="bg-surface-1/90 text-primary mb-4 flex h-14 w-14 items-center justify-center rounded-full backdrop-blur-sm transition group-hover:scale-105">
                    <CloudUpload size={26} />
                  </span>
                  <span className="text-foreground text-sm">
                    Upload Product Images
                  </span>
                  <span className="meta-font text-text-muted mt-1 text-[11px]">
                    Drag &amp; drop or browse files (PNG, JPG, WEBP)
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="bg-surface-2 rounded-lg p-5 sm:p-6">
                <SectionTitle title="Pricing" />
                <div className="space-y-4">
                  <CurrencyField
                    label="Price (¥)"
                    value={price}
                    onChange={setPrice}
                  />
                </div>
              </section>
              <section className="bg-surface-2 rounded-lg p-5 sm:p-6">
                <SectionTitle title="Inventory" />
                <div className="space-y-4">
                  <Field label="Stock Quantity">
                    <NumberCounter
                      value={stock}
                      onChange={setStock}
                      min={0}
                      placeholder="0"
                      ariaLabel="Stock quantity"
                    />
                  </Field>
                  <Field label="Low Stock Threshold">
                    <NumberCounter
                      value={threshold}
                      onChange={setThreshold}
                      min={0}
                      placeholder="5"
                      ariaLabel="Low stock threshold"
                    />
                  </Field>
                </div>
              </section>
            </div>
          </div>

          <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
            <section className="bg-surface-2 rounded-lg p-5">
              <AsideTitle title="Category" />
              <Select
                value={category || null}
                onValueChange={(value) => setCategory(value ?? "")}
              >
                <SelectTrigger
                  aria-label="Product category"
                  className="form-input h-auto w-full"
                >
                  <SelectValue placeholder="Select category..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((item) => (
                    <SelectItem
                      key={item.categoryId}
                      value={String(item.categoryId)}
                    >
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>

            <section className="bg-surface-2 rounded-lg p-5">
              <AsideTitle title="Visibility" />
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded p-2 hover:bg-white/10">
                <span className="text-foreground text-sm">
                  Visible in Store
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={visible}
                  onClick={() => setVisible((current) => !current)}
                  className={`relative h-6 w-11 rounded-full transition ${visible ? "bg-primary" : "bg-surface-4"}`}
                >
                  <span
                    className={`bg-foreground absolute top-1 h-4 w-4 rounded-full transition ${visible ? "left-6" : "left-1"}`}
                  />
                </button>
              </label>
            </section>

            <section className="bg-surface-2 rounded-lg p-5">
              <AsideTitle title="Product Preview" />
              <div className="bg-surface-2 overflow-hidden rounded-lg">
                <div className="bg-surface-2 relative flex aspect-square items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <Image
                      src={imagePreview}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <ImageIcon className="text-text-muted/40" size={48} />
                  )}
                </div>
                <div className="p-4">
                  <p className="text-foreground truncate text-sm">
                    {productName || "Product Name"}
                  </p>
                  <p className="meta-font text-primary mt-1 text-sm">
                    {formatYen(price || "0")}
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="heading-font text-foreground mb-5 text-xl font-medium">
      {title}
    </h2>
  );
}

function AsideTitle({ title }: { title: string }) {
  return (
    <h2 className="meta-font text-foreground mb-4 text-xs font-medium tracking-[0.12em] uppercase">
      {title}
    </h2>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-2 ${className}`}>
      <span className="meta-font text-text-muted block text-xs">{label}</span>
      {children}
    </label>
  );
}

function NumberCounter({
  value,
  onChange,
  min,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  min: number;
  placeholder: string;
  ariaLabel: string;
}) {
  const current = value === "" ? min : Number(value);

  function update(next: number) {
    onChange(String(Math.max(min, next)));
  }

  return (
    <div className="flex h-10.5 w-full items-center overflow-hidden rounded-md border border-(--glass-border) bg-(--surface-2)">
      <button
        type="button"
        aria-label={`Decrease ${ariaLabel.toLowerCase()}`}
        disabled={!Number.isFinite(current) || current <= min}
        onClick={() => update((Number.isFinite(current) ? current : min) - 1)}
        className="text-text-muted hover:text-primary hover:bg-surface-3 flex h-full w-11 shrink-0 items-center justify-center border-r border-(--glass-border) transition disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Minus size={15} />
      </button>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          onChange(next === "" || Number(next) >= min ? next : String(min));
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="number-input-no-spinner min-w-0 flex-1 self-stretch border-0 bg-transparent px-3 text-center text-sm text-(--foreground) outline-none"
      />
      <button
        type="button"
        aria-label={`Increase ${ariaLabel.toLowerCase()}`}
        onClick={() => update((Number.isFinite(current) ? current : min) + 1)}
        className="text-text-muted hover:text-primary hover:bg-surface-3 flex h-full w-11 shrink-0 items-center justify-center border-l border-(--glass-border) transition"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

function CurrencyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="relative">
        <span className="meta-font text-text-muted absolute top-1/2 left-3 -translate-y-1/2 text-xs">
          ¥
        </span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="0.00"
          className="form-input pl-10"
        />
      </div>
    </Field>
  );
}
