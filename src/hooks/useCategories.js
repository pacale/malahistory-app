import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useCategories() {
    const [categories, setCategories] = useState({})
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchCats() {
            const { data, error } = await supabase
                .from('historical_events')
                .select('main_category, sub_category')

            if (error) {
                console.error(error)
                setLoading(false)
                return
            }

            // Group by Main Category
            const mapping = {}
            data.forEach(row => {
                if (!mapping[row.main_category]) {
                    mapping[row.main_category] = new Set()
                }
                mapping[row.main_category].add(row.sub_category)
            })

            // Convert Sets to Arrays
            const finalMap = {}
            Object.keys(mapping).forEach(k => {
                finalMap[k] = Array.from(mapping[k])
            })

            setCategories(finalMap)
            setLoading(false)
        }
        fetchCats()
    }, [])

    return { categories, loading }
}
