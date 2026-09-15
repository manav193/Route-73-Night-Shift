namespace Route73.Core
{
    /// <summary>Contract implemented by world objects that accept player interaction.</summary>
    public interface IInteractable
    {
        /// <summary>Returns whether the object can currently be used.</summary>
        bool CanInteract();

        /// <summary>Returns the contextual prompt shown to the player.</summary>
        string GetInteractionPrompt();

        /// <summary>Executes the object's primary interaction.</summary>
        void Interact();
    }
}
