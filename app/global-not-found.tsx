import { brand } from "@/lib/brand";
import Layout from "./[[...slug]]/layout";
import NotFound from "./[[...slug]]/not-found";

export const metadata = { title: `Page not found | ${brand}` };

export default function GlobalNotFound() {
  return (
    <Layout params={Promise.resolve({})}>
      <NotFound />
    </Layout>
  );
}
