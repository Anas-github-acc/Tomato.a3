import defaultMdxComponents from "fumadocs-ui/mdx";
import { Step, Steps } from "fumadocs-ui/components/steps";
import type { MDXComponents } from "mdx/types";
import { ApiEndpoint } from "@/components/docs/api-endpoint";
import {
  HairlineArchitecture,
  OrderStateMachine,
} from "@/components/docs/hairline-architecture";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Step,
    Steps,
    ApiEndpoint,
    HairlineArchitecture,
    OrderStateMachine,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
