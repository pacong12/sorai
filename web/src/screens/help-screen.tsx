import { BookOpenIcon, CompassIcon, MailIcon } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { supportEmail } from "@/lib/brand"
import { m, site } from "@/lib/i18n"

/** Common questions, and where to write when they do not answer it. */
export function HelpScreen() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{site.faqTitle}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion>
            {site.faq.map(([question, answer]) => (
              <AccordionItem key={question} value={question}>
                <AccordionTrigger>{question}</AccordionTrigger>
                <AccordionContent>{answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{m.contactTitle}</h2>
          </CardTitle>
          <CardDescription>{m.contactIntro}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-2">
          <Button variant="outline" render={<Link to="/" state="tour" />}>
            <CompassIcon />
            {m.tourStart}
          </Button>
          <Button variant="outline" render={<a href="/docs" target="_blank" rel="noopener" />}>
            <BookOpenIcon />
            {site.navGuides}
          </Button>
          <Button variant="outline" render={<a href={`mailto:${supportEmail}`} />}>
            <MailIcon />
            <bdi dir="ltr">{supportEmail}</bdi>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
