import { ActionPanel, Action, Icon, List, showHUD, Form, Field } from "@raycast/api";
import { useEffect, useState } from "react";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

interface ListItem {
  id: string;
  icon: Icon;
  title: string;
  subtitle: string;
  accessory: string;
}

// Helper function to parse time duration strings (e.g., "00:32:26") into seconds
function parseDuration(duration: string): number {
  const [hours, minutes, seconds] = duration.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

// Helper function to format seconds back into a time duration string
function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formattedHours = String(hours).padStart(2, "0");
  const formattedMinutes = String(minutes).padStart(2, "0");
  const formattedSeconds = String(seconds).padStart(2, "0");

  return `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
}

export default function Command() {
  const [items, setItems] = useState<ListItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const command = "$HOME/.cargo/bin/rtw summary | sort";
        const { stdout, stderr } = await execAsync(command);

        if (stderr) {
          console.error("Command stderr:", stderr);
          showHUD(`Command failed: ${stderr}`);
          setIsLoading(false);
          return;
        }

        const lines = stdout.trim().split("\n");

        // Aggregate time by project
        const projectTimes: { [projectName: string]: number } = {};
        lines.forEach((line) => {
          const parts = line.split(/\s+/); // Split by any amount of whitespace
          if (parts.length >= 4) {
            const projectName = parts[0];
            const duration = parts[3]; // Duration is the fourth element

            if (projectName && duration) {
              const seconds = parseDuration(duration);
              projectTimes[projectName] = (projectTimes[projectName] || 0) + seconds;
            }
          }
        });

        // Create list items from aggregated data
        const listItems: ListItem[] = Object.entries(projectTimes).map(([projectName, totalSeconds], index) => ({
          id: String(index),
          title: projectName,
          subtitle: '',
          accessory: `${formatDuration(totalSeconds)}`,
        }));

        setItems(listItems);
        setIsLoading(false);
      } catch (error: any) {
        console.error("Error fetching data:", error);
        showHUD(`Failed to fetch data: ${error.message}`);
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleStartTask = async (taskTitle: string) => {
    try {
      const command = `$HOME/.cargo/bin/rtw start "${taskTitle}"`; // Quote the task title
      const { stdout, stderr } = await execAsync(command);

      if (stderr) {
        console.error("rtw start stderr:", stderr);
        showHUD(`rtw start failed: ${stderr}`);
      } else {
        showHUD(`Started task: ${taskTitle}`);
        // Optionally, refresh the list after starting the task
      }
    } catch (error: any) {
      console.error("Error starting task:", error);
      showHUD(`Failed to start task: ${error.message}`);
    }
  };

  return (
    <List isLoading={isLoading} onEmptyText="No tasks found. Start a new one!">
      {items.map((item) => (
        <List.Item
          key={item.id}
          title={item.title}
          subtitle={item.subtitle}
          accessories={[{ icon: Icon.Hourglass, text: item.accessory }]}
          actions={
            <ActionPanel>
              <Action
                title="Start Task"
                onAction={() => handleStartTask(item.title)}
              />
            </ActionPanel>
          }
        />
      ))}
      <List.EmptyView
          title="No tasks found"
          description="Start a new task by typing its name."
          actions={
            <ActionPanel>
              <Action.Push
                title="Start New Task"
                icon={Icon.Plus}
                target={
                  <Form
                    actions={
                      <ActionPanel>
                        <Action.SubmitForm
                          title="Start Task"
                          onSubmit={(values) => {
                            handleStartTask(values.taskTitle);
                          }}
                        />
                      </ActionPanel>
                    }
                  >
                    <Form.TextField id="taskTitle" title="Task Title" placeholder="Enter task name" />
                  </Form>
                }
              />
            </ActionPanel>
          }
        />
         <List.Item
          title="Start New Task"
          icon={Icon.Plus}
          actions={
            <ActionPanel>
              <Action.Push
                title="Start New Task"
                target={
                  <Form
                    actions={
                      <ActionPanel>
                        <Action.SubmitForm
                          title="Start Task"
                          onSubmit={(values) => {
                            handleStartTask(values.taskTitle);
                          }}
                        />
                      </ActionPanel>
                    }
                  >
                    <Form.TextField id="taskTitle" title="Task Title" placeholder="Enter task name" />
                  </Form>
                }
              />
            </ActionPanel>
          }
        />
    </List>
  );
}