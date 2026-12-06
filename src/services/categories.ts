import {
  validateCategoryFields,
  type Category,
} from '@/features/tasks/taskUtils'
import { supabase } from '@/lib/supabase'

export async function listCategories(userId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

export async function createCategory(
  userId: string,
  input: { name: string; color?: string },
): Promise<Category> {
  const validated = validateCategoryFields(input)

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: validated.name,
      color: validated.color,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Category "${validated.name}" already exists.`)
    }
    throw error
  }
  return data
}

export async function deleteCategory(
  userId: string,
  categoryId: string,
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId)

  if (error) throw error
}
