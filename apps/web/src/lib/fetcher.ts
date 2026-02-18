export const fetcher = async (url: string) => {
  const res = await fetch(url);
  
  if (!res.ok) {
    const error = new Error('An error occurred while fetching the data.');
    try {
        (error as any).info = await res.json();
    } catch (e) {
        (error as any).info = { raw: await res.text() };
    }
    (error as any).status = res.status;
    throw error;
  }
  
  return res.json();
};
