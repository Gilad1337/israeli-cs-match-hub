import { Link } from "react-router-dom";
import { Users, Map, Gamepad } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LobbyCardProps {
  id: string;
  gameMode: string;
  map: string;
  currentPlayers: number;
  maxPlayers: number;
  status: string;
  creatorName: string;
}

export function LobbyCard({
  id,
  gameMode,
  map,
  currentPlayers,
  maxPlayers,
  status,
  creatorName,
}: LobbyCardProps) {
  const getStatusColor = () => {
    switch (status) {
      case "waiting":
        return "bg-secondary/20 text-secondary border-secondary/50";
      case "full":
        return "bg-primary/20 text-primary border-primary/50";
      case "in_progress":
        return "bg-accent/20 text-accent border-accent/50";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "waiting":
        return "Waiting";
      case "full":
        return "Full";
      case "in_progress":
        return "In Progress";
      default:
        return status;
    }
  };

  return (
    <Link to={`/lobbies/${id}`}>
      <div className="glass-card rounded-xl p-6 hover-lift cursor-pointer group">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
              <Gamepad className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-gaming text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                {gameMode}
              </h3>
              <p className="text-sm text-muted-foreground">by {creatorName}</p>
            </div>
          </div>
          <Badge className={`${getStatusColor()} border font-gaming`}>
            {getStatusText()}
          </Badge>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Map className="w-4 h-4" />
            <span className="text-sm">{map}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="w-4 h-4" />
              <span className="text-sm">
                <span className={currentPlayers >= maxPlayers ? "text-primary font-bold" : "text-secondary font-bold"}>
                  {currentPlayers}
                </span>
                /{maxPlayers} Players
              </span>
            </div>
            
            {/* Progress bar */}
            <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  currentPlayers >= maxPlayers ? "bg-primary" : "bg-secondary"
                }`}
                style={{ width: `${(currentPlayers / maxPlayers) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
