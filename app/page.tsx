import DashedFrame from "@/components/DashedFrame";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-primary p-3 sm:p-5 lg:p-12">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[84rem] rounded-[3.9375rem] border-[5px] border-primary bg-white p-4 sm:min-h-[calc(100vh-2.5rem)] sm:p-6 lg:min-h-[58.25rem]">
        <DashedFrame
          className="flex-1"
          contentClassName="flex h-full items-center justify-center px-6 py-14 text-center sm:px-10 sm:py-20 lg:px-16"
        >
          <div className="w-full max-w-[67.5rem]">
            <h1 className="font-display text-[clamp(6rem,20vw,22.5rem)] leading-[0.86] tracking-[0.01em] text-primary">
              DARA
            </h1>

            <div className="mt-4 flex items-center justify-center gap-3 sm:mt-6 sm:gap-5">
              <span className="h-2.5 w-2.5 rounded-full bg-black" />
              <p className="font-mono text-[clamp(1rem,2.5vw,2rem)] font-medium leading-[1.35] tracking-[-0.02em] text-foreground">
                Everyone-friendly dataset documentation
              </p>
              <span className="h-2.5 w-2.5 rounded-full bg-black" />
            </div>

            <Link
              href="/intro"
              className="mt-12 inline-flex items-center justify-center rounded-[0.875rem] bg-primary px-8 py-4 text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em] text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              <span className="font-display">START</span>
            </Link>
          </div>
        </DashedFrame>
      </div>
    </main>
  );
}
