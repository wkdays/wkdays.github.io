import { z } from "zod";

export const TodoItemSchema = z.object({
  id: z.string(),
  summary: z.string().min(1),
  createdAt: z.string(),
  source: z.enum(["tool", "webhook", "file"]).default("tool"),
});

export type TodoItem = z.infer<typeof TodoItemSchema>;

export const AddIdeaInputSchema = z.object({ summary: z.string().min(1) });
export type AddIdeaInput = z.infer<typeof AddIdeaInputSchema>;