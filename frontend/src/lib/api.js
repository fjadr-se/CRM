export async function apiRequest(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData

  const config = {
    credentials: 'include',
    ...options,
    headers: isFormData
      ? { ...(options.headers || {}) }
      : {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
  }

  if (options.body && typeof options.body !== 'string' && !isFormData) {
    config.body = JSON.stringify(options.body)
  }

  const response = await fetch(path, config)
  const text = await response.text()

  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed')
  }

  return data
}
