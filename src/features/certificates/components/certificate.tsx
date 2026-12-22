import Image from "next/image";

/** Printable certificate (landscape). Print → "Save as PDF" to download. */
export function Certificate({ name, course, serial, issuedAt, verifyUrl }: { name: string; course: string; serial: string; issuedAt: string; verifyUrl: string }) {
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(new Date(issuedAt));
  return (
    <article className="relative mx-auto aspect-[1.414/1] w-full max-w-4xl overflow-hidden rounded-xl bg-white px-[8%] py-[7%] text-center text-brand-navy shadow-sm print:shadow-none">
      <Image src="/brand/certificate-bg.webp" alt="" fill sizes="(min-width: 896px) 896px, 100vw" className="object-fill" priority />
      <div className="relative flex h-full flex-col items-center justify-between">
        <Image src="/brand/logo.png" alt="Tekzow Academy" width={715} height={70} className="h-[7%] w-auto min-h-6" />
        <div>
          <p className="text-[clamp(0.7rem,1.6vw,1rem)] font-semibold tracking-[0.35em] text-brand-blue-deep uppercase">Certificate of completion</p>
          <p className="mt-[2%] text-[clamp(0.75rem,1.4vw,0.95rem)] text-muted-foreground">This is to certify that</p>
          <p className="mt-[1%] font-serif text-[clamp(1.5rem,4.5vw,3rem)] font-bold">{name}</p>
          <p className="mt-[1%] text-[clamp(0.75rem,1.4vw,0.95rem)] text-muted-foreground">has successfully completed the course</p>
          <p className="mt-[1%] text-[clamp(1rem,2.6vw,1.75rem)] font-semibold text-brand-blue-deep">{course}</p>
        </div>
        <div className="flex w-full items-end justify-between gap-4 pr-[14%] text-left text-[clamp(0.6rem,1.1vw,0.8rem)]">
          <div>
            <p className="font-semibold">Issued {date}</p>
            <p className="text-muted-foreground">Certificate ID {serial}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">Tekzow Academy</p>
            <p className="text-muted-foreground">Verify at {verifyUrl}</p>
          </div>
        </div>
      </div>
    </article>
  );
}
