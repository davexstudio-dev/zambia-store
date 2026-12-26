import { Kbd, KbdGroup } from "@/components/atoms/kbd"
import { SidebarTrigger } from "@/components/atoms/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/atoms/tooltip"

export function CustomSidebarTrigger() {
  return (
    <Tooltip>
      <TooltipTrigger
        delay={1000}
        render={<SidebarTrigger aria-label="Afficher ou masquer le menu" />}
      />
      <TooltipContent className="px-2 py-1" side="right">
        Afficher ou masquer le menu{" "}
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>b</Kbd>
        </KbdGroup>
      </TooltipContent>
    </Tooltip>
  )
}
