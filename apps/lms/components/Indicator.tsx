import Link from "next/link"

export default function Indicator() {
  return (
    <div className="flex items-center justify-center pt-4 mt-2 text-xs text-muted-foreground">
      <Link href="https://www.citchennai.edu.in/" target="_blank" rel="noopener noreferrer">
        CIT LMS · Chennai Institute of Technology
      </Link>
    </div>
  )
}
