import { supabase } from "./client";

/** Único bucket de imagens da aplicação. */
export const STORAGE_BUCKET = "producer-images";

/** Gera um nome de arquivo único com timestamp + slug aleatório. */
export function uniqueFileName(originalName: string): string {
  const ext = originalName.split(".").pop()?.toLowerCase() ?? "jpg";
  const slug = Math.random().toString(36).slice(2, 9);
  return `${Date.now()}-${slug}.${ext}`;
}

/**
 * Faz upload de um arquivo para o bucket padrão.
 * Retorna a URL pública do arquivo enviado.
 */
export async function uploadImage(
  file: File,
  storagePath: string
): Promise<string> {
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, { upsert: false });

  if (error) {
    if (
      error.message.toLowerCase().includes("bucket not found") ||
      error.message.toLowerCase().includes("not found")
    ) {
      throw new Error(
        "Erro ao enviar imagem: bucket de storage não encontrado. Verifique a configuração do Supabase."
      );
    }
    if (error.message.toLowerCase().includes("duplicate") || error.message.includes("23505")) {
      throw new Error("Erro ao enviar imagem: arquivo com este nome já existe.");
    }
    throw new Error(`Erro ao enviar imagem: ${error.message}`);
  }

  return getPublicUrl(storagePath);
}

/** Retorna a URL pública de um arquivo já armazenado. */
export function getPublicUrl(storagePath: string): string {
  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(storagePath);
  return data.publicUrl;
}
