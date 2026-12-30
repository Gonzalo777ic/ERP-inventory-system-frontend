import React, { useState } from "react";
import { Search, Plus, Trash2, DollarSign } from "lucide-react";
import { SaleDetailPayload } from "../../types/store";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../ui/table";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { ScrollArea } from "../ui/scroll-area";

import { useQuery } from "@tanstack/react-query";
import { getProducts } from "../../api/services/products";


const DEFAULT_TAX_RATE_ID = 1;

interface ProductReference {
    id: number;
    name: string;
    sku: string;
    price: number;
    taxRateId: number | null;
}

export interface CartItemPayload extends SaleDetailPayload {
    tempKey: number;
}

const addItemSchema = z.object({
    quantity: z.number().int().min(1, "Mínimo 1 unidad"),
});

type AddItemFormData = z.infer<typeof addItemSchema>;

interface SaleDetailManagerProps {
    details: CartItemPayload[];
    setDetails: (details: CartItemPayload[]) => void;
}

const SaleDetailManager: React.FC<SaleDetailManagerProps> = ({ details, setDetails }) => {
    const { toast } = useToast();
    const [selectedProduct, setSelectedProduct] = useState<ProductReference | null>(null);
    const [searchTerm, setSearchTerm] = useState("");



    const { data: products = [], isLoading } = useQuery<ProductReference[]>({
        queryKey: ["products-for-sale"],
        queryFn: async () => {
            const rawProducts = await getProducts();

            return rawProducts.map((p) => ({
                id: p.id,
                name: p.name,
                sku: p.sku,
                price: p.price,

                taxRateId: DEFAULT_TAX_RATE_ID
            }));
        },
        staleTime: 1000 * 60 * 10,
    });

    const addItemForm = useForm<AddItemFormData>({
        resolver: zodResolver(addItemSchema),
        defaultValues: { quantity: 1 },
    });

    const handleSearch = () => {
        if (!searchTerm.trim()) return;

        const product = products.find(
            (p) =>
                p.sku.toLowerCase() === searchTerm.toLowerCase().trim() ||
                p.name.toLowerCase().includes(searchTerm.toLowerCase())
        );

        if (!product) {
            setSelectedProduct(null);
            toast({
                title: "No encontrado",
                description: "Producto no encontrado por SKU/Nombre.",
                variant: "destructive",
            });
            return;
        }

        setSelectedProduct(product);

        setTimeout(() => addItemForm.setFocus("quantity"), 50);
    };

    const handleAddItem = (data: AddItemFormData) => {
        if (!selectedProduct) {
            toast({ title: "Error", description: "Debe seleccionar un producto primero.", variant: "destructive" });
            return;
        }

        const effectiveTaxRateId = (selectedProduct.taxRateId && selectedProduct.taxRateId > 0) 
            ? selectedProduct.taxRateId 
            : DEFAULT_TAX_RATE_ID;

        const newDetail: CartItemPayload = {
            productId: selectedProduct.id,
            unitPrice: selectedProduct.price,
            quantity: data.quantity,
            subtotal: selectedProduct.price * data.quantity,
            taxRateId: effectiveTaxRateId,
            promotionId: null,

            tempKey: Date.now() + Math.random(), 
        };


        setDetails([...details, newDetail]);
        

        setSelectedProduct(null);
        setSearchTerm("");
        addItemForm.reset({ quantity: 1 });
        
        toast({ title: "Ítem Añadido", description: `Producto añadido: ${selectedProduct.name}` });
    };

    const handleDelete = (tempKey: number) => {
        setDetails(details.filter((item) => item.tempKey !== tempKey));
        toast({ title: "Ítem quitado", description: "El ítem se quitó de la lista." });
    };

    const totalVenta = details.reduce((sum, item) => sum + item.subtotal, 0);

    return (
        <div className="space-y-6">
            <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800 space-y-4">
                <h4 className="font-medium">Añadir Producto</h4>

                <div className="flex gap-2">
                    <Input
                        value={searchTerm}
                        placeholder="Buscar por SKU o nombre..."
                        className="flex-grow"
                        onChange={(e) => setSearchTerm(e.target.value)}

                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleSearch();
                            }
                        }}
                    />
                    <Button onClick={handleSearch} variant="outline" type="button">
                        <Search className="w-4 h-4 mr-1" /> Buscar
                    </Button>
                </div>

                {isLoading && <p className="text-xs text-muted-foreground">Cargando catálogo...</p>}

                {selectedProduct && (
                    <Form {...addItemForm}>
                        {/* NOTA: No usamos <form> tag aquí para evitar anidamiento 
                           de forms si el componente padre ya es un form 
                        */}
                        <div className="grid grid-cols-4 gap-4 items-end animate-in fade-in slide-in-from-top-2 duration-200">
                            <FormItem className="col-span-2">
                                <FormLabel>Producto Seleccionado</FormLabel>
                                <Input readOnly value={`${selectedProduct.name} (S/. ${selectedProduct.price.toFixed(2)})`} className="bg-slate-100" />
                            </FormItem>

                            <FormField
                                control={addItemForm.control}
                                name="quantity"
                                render={({ field }) => (
                                    <FormItem className="col-span-1">
                                        <FormLabel>Cantidad</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                {...field} 
                                                onChange={(e) => field.onChange(Number(e.target.value))} 
                                                min={1} 
                                                onKeyDown={(e) => {
                                                    if(e.key === "Enter") {
                                                        e.preventDefault();
                                                        addItemForm.handleSubmit(handleAddItem)();
                                                    }
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button type="button" onClick={addItemForm.handleSubmit(handleAddItem)} className="col-span-1 bg-slate-900 text-white hover:bg-slate-800">
                                <Plus className="w-4 h-4 mr-1" /> Añadir
                            </Button>
                        </div>
                    </Form>
                )}
            </div>

            <h4 className="font-medium pt-2 flex justify-between items-center">
                Ítems en Carrito ({details.length})
                <span className="text-xl font-bold text-green-700 flex items-center">
                    <DollarSign className="w-5 h-5 mr-1" /> Total: S/. {totalVenta.toFixed(2)}
                </span>
            </h4>

            <ScrollArea className="h-[250px] border rounded-lg bg-white">
                {details.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 flex flex-col items-center justify-center h-full">
                        <Search className="w-8 h-8 mb-2 opacity-20" />
                        <p>No hay productos en el carrito.</p>
                        <p className="text-xs">Busque y añada productos arriba.</p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Producto ID</TableHead>
                                <TableHead>Precio Unit.</TableHead>
                                <TableHead>Cant.</TableHead>
                                <TableHead>Subtotal</TableHead>
                                <TableHead>Impuesto ID</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {details.map((item) => (
                                <TableRow key={item.tempKey}>
                                    <TableCell className="font-mono text-xs">{item.productId}</TableCell>
                                    <TableCell>S/. {item.unitPrice.toFixed(2)}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell className="font-bold text-slate-700">S/. {item.subtotal.toFixed(2)}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{item.taxRateId}</TableCell>
                                    <TableCell className="text-right">
                                        <Button type="button" variant="ghost" size="sm" title="Quitar" aria-label="Quitar ítem" onClick={() => handleDelete(item.tempKey)} className="hover:bg-red-50 hover:text-red-600">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </ScrollArea>
        </div>
    );
};

export default SaleDetailManager;