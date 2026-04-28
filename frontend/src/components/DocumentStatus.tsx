// author: Javier Loncon Barria
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface DocumentStatusProps {
  documentNames: string[];
  onStatusChange: (document: string, status: boolean) => void;
}

const DocumentStatus: React.FC<DocumentStatusProps> = ({
  documentNames,
  onStatusChange,
}) => {
  const [documentStatuses, setDocumentStatuses] = useState(
    documentNames.reduce((acc, name) => {
      acc[name] = false;
      return acc;
    }, {} as { [key: string]: boolean })
  );

  const handleCheckboxChange = (document: string) => {
    const newStatus = !documentStatuses[document];
    setDocumentStatuses({ ...documentStatuses, [document]: newStatus });
    onStatusChange(document, newStatus);
  };

  return (
    <div className="space-y-2">
      {documentNames.map((document) => (
        <div key={document} className="flex items-center space-x-2">
          <Checkbox
            id={document}
            checked={documentStatuses[document]}
            onCheckedChange={() => handleCheckboxChange(document)}
          />
          <Label htmlFor={document}>{document}</Label>
        </div>
      ))}
    </div>
  );
};

export default DocumentStatus;
